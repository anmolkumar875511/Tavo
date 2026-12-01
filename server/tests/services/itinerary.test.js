import '../helpers/setupEnv.js';
import { afterEach, mock, test } from 'node:test';
import assert from 'node:assert/strict';
import { Activity } from '../../src/models/Activity.js';
import { Destination } from '../../src/models/Destination.js';
import {
  addActivity,
  addDestination,
  removeDestination,
  reorderActivities,
  reorderDestinations,
  updateActivity,
  updateDestination,
} from '../../src/services/itineraryService.js';
import { fakeTrip, oid, query } from '../helpers/fakes.js';

afterEach(() => mock.restoreAll());

const trip = fakeTrip(); // 1 to 5 Dec 2026
const day = (d, time = '10:00') => new Date(`2026-12-0${d}T${time}:00Z`);

const stubLastDestination = (last) =>
  mock.method(Destination, 'findOne', () => query(last));

test('first destination starts on the trip start date and gets order 0', async () => {
  stubLastDestination(null);
  let created;
  mock.method(Destination, 'create', async (doc) => (created = doc));

  await addDestination(trip, { name: 'Goa', lat: 15.3, lng: 74 });

  assert.equal(created.order, 0);
  assert.deepEqual(created.arrivalDate, day(1, '00:00'));
  assert.deepEqual(created.departureDate, day(3, '00:00'));
});

test('next destination continues from the last departure', async () => {
  stubLastDestination({ order: 2, departureDate: day(3, '00:00') });
  let created;
  mock.method(Destination, 'create', async (doc) => (created = doc));

  await addDestination(trip, { name: 'Gokarna', lat: 14.5, lng: 74.3 });

  assert.equal(created.order, 3);
  assert.deepEqual(created.arrivalDate, day(3, '00:00'));
});

test('a stay outside the trip dates is rejected with field errors', async () => {
  stubLastDestination(null);
  await assert.rejects(
    addDestination(trip, {
      name: 'Goa',
      lat: 1,
      lng: 1,
      arrivalDate: day(9),
      departureDate: day(10),
    }),
    (error) => error.statusCode === 400 && 'arrivalDate' in error.details,
  );
});

test('updateDestination rejects stale versions and bad dates', async () => {
  const destination = {
    version: 2,
    arrivalDate: day(1),
    departureDate: day(2),
    save: mock.fn(async () => {}),
  };
  await assert.rejects(updateDestination(destination, trip, { version: 1, name: 'x' }), {
    statusCode: 409,
  });
  await assert.rejects(updateDestination(destination, trip, { departureDate: day(9) }), {
    statusCode: 400,
  });

  await updateDestination(destination, trip, { version: 2, departureDate: day(4) });
  assert.equal(destination.version, 3);
  assert.equal(destination.save.mock.callCount(), 1);
});

test('removing a destination deletes its activities and closes the gap in the order', async () => {
  const [a, c] = [oid(), oid()];
  const destination = {
    _id: oid(),
    tripId: trip._id,
    deleteOne: mock.fn(async () => {}),
  };
  const deleteMany = mock.method(Activity, 'deleteMany', async () => {});
  mock.method(Destination, 'find', () => query([{ _id: a }, { _id: c }]));
  const bulkWrite = mock.method(Destination, 'bulkWrite', async () => {});

  await removeDestination(destination);

  assert.equal(deleteMany.mock.callCount(), 1);
  assert.equal(destination.deleteOne.mock.callCount(), 1);
  const ops = bulkWrite.mock.calls[0].arguments[0];
  assert.deepEqual(
    ops.map((op) => op.updateOne.update.$set.order),
    [0, 1],
  );
});

test('reorderDestinations needs every destination exactly once', async () => {
  const [a, b] = [oid(), oid()];
  mock.method(Destination, 'find', () => query([{ id: String(a) }, { id: String(b) }]));
  const bulkWrite = mock.method(Destination, 'bulkWrite', async () => {});

  await assert.rejects(reorderDestinations(trip._id, [String(a)]), { statusCode: 400 });
  await assert.rejects(reorderDestinations(trip._id, [String(a), String(a)]), {
    statusCode: 400,
  });
  assert.equal(bulkWrite.mock.callCount(), 0);

  await reorderDestinations(trip._id, [String(b), String(a)]);
  assert.equal(bulkWrite.mock.callCount(), 1);
});

test('addActivity needs a destination of this trip inside the trip dates', async () => {
  mock.method(Destination, 'findOne', async () => null);
  await assert.rejects(
    addActivity(trip, { destinationId: String(oid()), title: 'Beach', start: day(2) }),
    { statusCode: 404 },
  );

  mock.method(Destination, 'findOne', async () => ({ _id: oid() }));
  await assert.rejects(
    addActivity(trip, { destinationId: String(oid()), title: 'Beach', start: day(9) }),
    (error) => error.statusCode === 400 && 'start' in error.details,
  );
});

test('addActivity puts the new activity last on its day', async () => {
  mock.method(Destination, 'findOne', async () => ({ _id: oid() }));
  mock.method(Activity, 'findOne', () => query({ order: 4 }));
  let created;
  mock.method(Activity, 'create', async (doc) => (created = doc));

  await addActivity(trip, {
    destinationId: String(oid()),
    title: 'Beach',
    start: day(2),
  });
  assert.equal(created.order, 5);
});

test('updateActivity validates times and puts a moved activity at the end of its new day', async () => {
  const activity = {
    destinationId: oid(),
    start: day(2),
    end: day(2, '12:00'),
    order: 0,
    version: 1,
    save: mock.fn(async () => {}),
  };
  await assert.rejects(updateActivity(activity, trip, { version: 0 + 5, title: 'x' }), {
    statusCode: 409,
  });
  await assert.rejects(updateActivity(activity, trip, { end: day(2, '08:00') }), {
    statusCode: 400,
  });

  mock.method(Activity, 'findOne', () => query({ order: 1 }));
  await updateActivity(activity, trip, { start: day(3), end: day(3, '11:00') });
  assert.equal(activity.order, 2);
  assert.equal(activity.version, 2);
});

test('reorderActivities only accepts activities of one destination and one day', async () => {
  const destinationId = oid();
  const [a, b] = [oid(), oid()];
  const rows = [
    { destinationId, start: day(2, '09:00') },
    { destinationId, start: day(2, '15:00') },
  ];
  const bulkWrite = mock.method(Activity, 'bulkWrite', async () => {});

  mock.method(Activity, 'find', async () => rows);
  await reorderActivities(trip._id, [String(b), String(a)]);
  assert.equal(bulkWrite.mock.callCount(), 1);

  mock.method(Activity, 'find', async () => [rows[0], { destinationId, start: day(3) }]);
  await assert.rejects(reorderActivities(trip._id, [String(a), String(b)]), {
    statusCode: 400,
  });

  mock.method(Activity, 'find', async () => [rows[0]]);
  await assert.rejects(reorderActivities(trip._id, [String(a), String(b)]), {
    statusCode: 400,
  });
});
