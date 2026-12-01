import '../helpers/setupEnv.js';
import { afterEach, mock, test } from 'node:test';
import assert from 'node:assert/strict';
import { Activity } from '../../src/models/Activity.js';
import { Destination } from '../../src/models/Destination.js';
import { Expense } from '../../src/models/Expense.js';
import { Settlement } from '../../src/models/Settlement.js';
import { Trip } from '../../src/models/Trip.js';
import {
  createTrip,
  deleteTrip,
  getTripById,
  getTripForMember,
  hasRole,
  joinTrip,
  roleOf,
  updateTrip,
} from '../../src/services/tripService.js';
import { fakeTrip, fakeUser, oid, query } from '../helpers/fakes.js';

afterEach(() => mock.restoreAll());

const ana = fakeUser({ name: 'Ana' });
const ben = fakeUser({ name: 'Ben' });
const trip = () =>
  fakeTrip({
    members: [
      { user: ana, role: 'owner' },
      { user: ben, role: 'viewer' },
    ],
  });

test('roleOf finds a member by populated or plain id, and null for strangers', () => {
  const t = trip();
  assert.equal(roleOf(t, ana.id), 'owner');
  assert.equal(roleOf(t, ben._id), 'viewer');
  assert.equal(roleOf(t, String(oid())), null);
});

test('hasRole follows owner > editor > viewer', () => {
  assert.ok(hasRole('owner', 'editor'));
  assert.ok(hasRole('editor', 'editor'));
  assert.ok(!hasRole('viewer', 'editor'));
  assert.ok(!hasRole(null, 'viewer'));
});

test('createTrip rejects an end date before the start date', async () => {
  await assert.rejects(
    createTrip(ana.id, {
      title: 'Goa',
      startDate: new Date('2026-12-05'),
      endDate: new Date('2026-12-01'),
    }),
    { statusCode: 400 },
  );
});

test('createTrip makes the creator the owner and retries a taken invite code', async () => {
  const taken = [{ _id: 1 }, null];
  mock.method(Trip, 'exists', async () => taken.shift());
  let created;
  mock.method(Trip, 'create', async (doc) => {
    created = doc;
    return { id: String(oid()) };
  });
  mock.method(Trip, 'findById', () => query(fakeTrip()));

  await createTrip(ana.id, {
    title: 'Goa',
    startDate: new Date('2026-12-01'),
    endDate: new Date('2026-12-05'),
  });

  assert.deepEqual(created.members, [{ userId: ana.id, role: 'owner' }]);
  assert.equal(created.inviteCode.length, 8);
  assert.equal(taken.length, 0);
});

test('getTripById treats a bad id and a missing trip the same way', async () => {
  await assert.rejects(getTripById('not-an-id'), { statusCode: 404 });
  mock.method(Trip, 'findById', () => query(null));
  await assert.rejects(getTripById(String(oid())), { statusCode: 404 });
});

test('getTripForMember hides trips from people who are not members', async () => {
  const t = trip();
  mock.method(Trip, 'findById', () => query(t));
  assert.equal((await getTripForMember(t.id, ana.id)).role, 'owner');
  await assert.rejects(getTripForMember(t.id, String(oid())), { statusCode: 404 });
});

test('updateTrip validates the merged dates before saving', async () => {
  const t = trip();
  await assert.rejects(updateTrip(t, { endDate: new Date('2026-11-01') }), {
    statusCode: 400,
  });
  assert.equal(t.saved, 0);

  await updateTrip(t, { title: 'Goa 2' });
  assert.equal(t.title, 'Goa 2');
  assert.equal(t.saved, 1);
});

test('deleteTrip removes everything that belongs to the trip', async () => {
  const removed = [];
  for (const Model of [Destination, Activity, Expense, Settlement]) {
    mock.method(Model, 'deleteMany', async (filter) =>
      removed.push([Model.modelName, filter.tripId]),
    );
  }
  const t = trip();
  await deleteTrip(t);
  assert.deepEqual(removed.map(([name]) => name).sort(), [
    'Activity',
    'Destination',
    'Expense',
    'Settlement',
  ]);
  assert.ok(removed.every(([, id]) => id === t._id));
  assert.ok(t.deleted);
});

test('joinTrip adds new people as editors and ignores people already in', async () => {
  const t = fakeTrip({ members: [{ user: ana, role: 'owner' }] });
  t.members.push = mock.fn(t.members.push.bind(t.members));
  mock.method(Trip, 'findOne', () => query(t));
  mock.method(Trip, 'findById', () => query(t));

  const same = await joinTrip(ana.id, 'ABCD2345');
  assert.equal(same.joined, false);
  assert.equal(t.saved, 0);

  const newcomer = String(oid());
  const result = await joinTrip(newcomer, 'ABCD2345');
  assert.equal(result.joined, true);
  assert.deepEqual(t.members.at(-1), { userId: newcomer, role: 'editor' });
  assert.equal(t.saved, 1);
});

test('joinTrip tells people when the code matches nothing', async () => {
  mock.method(Trip, 'findOne', () => query(null));
  await assert.rejects(joinTrip(ana.id, 'ZZZZZZZZ'), { statusCode: 404 });
});
