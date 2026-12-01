import '../helpers/setupEnv.js';
import { afterEach, mock, test } from 'node:test';
import assert from 'node:assert/strict';
import { Activity } from '../../src/models/Activity.js';
import { Destination } from '../../src/models/Destination.js';
import { getConflicts } from '../../src/services/conflictService.js';
import { oid, query } from '../helpers/fakes.js';

afterEach(() => mock.restoreAll());

const tripId = oid();
const destination = {
  _id: oid(),
  tripId,
  name: 'Udaipur',
  lat: 24.58,
  lng: 73.71,
  order: 0,
  arrivalDate: new Date(),
  departureDate: new Date(),
  version: 1,
};
const activity = (title, from, to) => ({
  _id: oid(),
  tripId,
  destinationId: destination._id,
  title,
  category: 'sightseeing',
  start: new Date(`2026-12-02T${from}:00Z`),
  end: new Date(`2026-12-02T${to}:00Z`),
  cost: 0,
  notes: '',
  order: 0,
  version: 1,
});

const stub = (activities) => {
  mock.method(Destination, 'find', () => query([destination]));
  mock.method(Activity, 'find', () => query(activities));
};

test('counts errors and warnings separately', async () => {
  stub([activity('Palace', '10:00', '13:00'), activity('Lunch', '12:00', '14:00')]);
  const result = await getConflicts(tripId);
  assert.equal(result.errorCount, 1);
  assert.equal(result.warningCount, 0);
  assert.equal(result.conflicts[0].type, 'overlap');
});

test('a clean plan has no conflicts', async () => {
  stub([activity('Palace', '10:00', '12:00'), activity('Lunch', '12:30', '14:00')]);
  const result = await getConflicts(tripId);
  assert.deepEqual(result, { conflicts: [], errorCount: 0, warningCount: 0 });
});

test('a day over the limit raises one overload warning', async () => {
  stub([activity('Marathon day', '06:00', '21:00')]);
  const result = await getConflicts(tripId);
  assert.equal(result.warningCount, 1);
  assert.equal(result.conflicts[0].type, 'overload');
});
