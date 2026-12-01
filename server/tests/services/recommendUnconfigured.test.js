import '../helpers/setupEnv.js';
import { afterEach, mock, test } from 'node:test';
import assert from 'node:assert/strict';
import { Activity } from '../../src/models/Activity.js';
import { Destination } from '../../src/models/Destination.js';
import { Expense } from '../../src/models/Expense.js';
import { recommendForDay } from '../../src/services/recommendService.js';
import { fakeTrip, oid, query } from '../helpers/fakes.js';

afterEach(() => mock.restoreAll());

test('without an OpenTripMap key the app answers "unavailable" and calls nothing', async () => {
  mock.method(Destination, 'findOne', async () => ({
    _id: oid(),
    name: 'Goa',
    lat: 15,
    lng: 74,
  }));
  mock.method(Activity, 'find', async () => []);
  mock.method(Expense, 'find', () => query([]));
  const fetch = mock.method(globalThis, 'fetch', async () => {
    throw new Error('should not be called');
  });

  const result = await recommendForDay({
    trip: fakeTrip(),
    destinationId: String(oid()),
    day: '2026-12-02',
  });

  assert.equal(result.source, 'unavailable');
  assert.equal(fetch.mock.callCount(), 0);
});
