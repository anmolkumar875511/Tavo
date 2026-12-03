import '../helpers/setupEnv.js';
import { after, afterEach, before, mock, test } from 'node:test';
import assert from 'node:assert/strict';
import { Activity } from '../../src/models/Activity.js';
import { Destination } from '../../src/models/Destination.js';
import { Trip } from '../../src/models/Trip.js';
import { startApi, signInAs } from '../helpers/api.js';
import { fakeTrip, fakeUser, query } from '../helpers/fakes.js';

let api;
before(async () => {
  api = await startApi();
});
after(() => api.close());
afterEach(() => mock.restoreAll());

const [owner, viewer, stranger] = ['Olu', 'Vik', 'Sam'].map((name) => fakeUser({ name }));
const trip = fakeTrip({
  members: [
    { user: owner, role: 'owner' },
    { user: viewer, role: 'viewer' },
  ],
});
const open = () => {
  mock.method(Trip, 'findById', () => query(trip));
  mock.method(Destination, 'find', () => query([]));
  mock.method(Activity, 'find', () => query([]));
};

test('any member can read the weather, and with weather turned off it is empty', async () => {
  open();
  for (const user of [owner, viewer]) {
    const res = await api.request(`/trips/${trip.id}/weather`, { token: signInAs(user) });
    assert.equal(res.status, 200);
    assert.deepEqual(res.body, { enabled: false, days: {} });
  }
});

test('a stranger cannot read the weather of a trip', async () => {
  open();
  const res = await api.request(`/trips/${trip.id}/weather`, {
    token: signInAs(stranger),
  });
  assert.equal(res.status, 404);
});

test('conflicts still work when weather is off', async () => {
  open();
  const res = await api.request(`/trips/${trip.id}/conflicts`, {
    token: signInAs(viewer),
  });
  assert.equal(res.status, 200);
  assert.deepEqual(res.body, { conflicts: [], errorCount: 0, warningCount: 0 });
});
