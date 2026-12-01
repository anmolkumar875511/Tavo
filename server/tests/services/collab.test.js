import '../helpers/setupEnv.js';
import { afterEach, mock, test } from 'node:test';
import assert from 'node:assert/strict';
import { Trip } from '../../src/models/Trip.js';
import { announceTripDeleted, recordChange } from '../../src/services/collabService.js';
import { EVENTS } from '../../src/sockets/events.js';
import { setIo } from '../../src/sockets/realtime.js';
import { query } from '../helpers/fakes.js';

const sent = [];
const left = [];
const io = {
  to: (room) => ({ emit: (event, payload) => sent.push({ room, event, payload }) }),
  in: (room) => ({ socketsLeave: () => left.push(room) }),
};

afterEach(() => {
  mock.restoreAll();
  sent.length = 0;
  left.length = 0;
  setIo(null);
});

const user = { id: 'u1', name: 'Ana' };

test('a change bumps the trip version and tells everyone in the trip room', async () => {
  setIo(io);
  const update = mock.method(Trip, 'findByIdAndUpdate', () => query({ version: 8 }));

  await recordChange({
    tripId: 't1',
    user,
    event: EVENTS.EXPENSE,
    entity: 'expense',
    action: 'created',
  });

  assert.deepEqual(update.mock.calls[0].arguments[1].$inc, { version: 1 });
  assert.equal(update.mock.calls[0].arguments[1].$set.lastEditedBy, 'u1');
  assert.equal(sent.length, 1);
  assert.equal(sent[0].room, 'trip:t1');
  assert.equal(sent[0].event, EVENTS.EXPENSE);
  assert.deepEqual(
    {
      version: sent[0].payload.version,
      by: sent[0].payload.by,
      entity: sent[0].payload.entity,
    },
    { version: 8, by: user, entity: 'expense' },
  );
});

test('a failure while announcing never fails the request that already succeeded', async () => {
  setIo(io);
  mock.method(console, 'error', () => {}); // the failure is logged on purpose
  mock.method(Trip, 'findByIdAndUpdate', () => {
    throw new Error('db down');
  });
  await assert.doesNotReject(
    recordChange({
      tripId: 't1',
      user,
      event: EVENTS.ITINERARY,
      entity: 'destination',
      action: 'created',
    }),
  );
  assert.equal(sent.length, 0);
});

test('nothing is sent for a trip that no longer exists', async () => {
  setIo(io);
  mock.method(Trip, 'findByIdAndUpdate', () => query(null));
  await recordChange({
    tripId: 't1',
    user,
    event: EVENTS.ITINERARY,
    entity: 'destination',
    action: 'created',
  });
  assert.equal(sent.length, 0);
});

test('deleting a trip announces it and empties the room', () => {
  setIo(io);
  announceTripDeleted({ tripId: 't9', user });
  assert.equal(sent[0].payload.action, 'deleted');
  assert.deepEqual(left, ['trip:t9']);
});

test('without sockets running (tests, scripts) publishing is a harmless no-op', async () => {
  mock.method(Trip, 'findByIdAndUpdate', () => query({ version: 2 }));
  await assert.doesNotReject(
    recordChange({
      tripId: 't1',
      user,
      event: EVENTS.TRIP,
      entity: 'trip',
      action: 'updated',
    }),
  );
});
