import '../helpers/setupEnv.js';
import { afterEach, mock, test } from 'node:test';
import assert from 'node:assert/strict';
import { Activity } from '../../src/models/Activity.js';
import { Destination } from '../../src/models/Destination.js';
import { Trip } from '../../src/models/Trip.js';
import {
  buildSharedCalendar,
  buildTripCalendar,
} from '../../src/services/calendarService.js';
import {
  disableSharing,
  enableSharing,
  getSharedTrip,
} from '../../src/services/shareService.js';
import { sharedTripView } from '../../src/views/shareView.js';
import { fakeTrip, oid, query } from '../helpers/fakes.js';

afterEach(() => mock.restoreAll());

const destination = () => ({
  _id: oid(),
  tripId: oid(),
  name: 'Jaipur',
  lat: 26.9,
  lng: 75.8,
  order: 0,
  arrivalDate: new Date('2026-12-01T00:00:00Z'),
  departureDate: new Date('2026-12-03T00:00:00Z'),
  version: 1,
});
const activityFor = (d) => ({
  _id: oid(),
  tripId: d.tripId,
  destinationId: d._id,
  title: 'Amber Fort',
  category: 'sightseeing',
  start: new Date('2026-12-02T09:00:00Z'),
  end: new Date('2026-12-02T11:00:00Z'),
  cost: 750,
  notes: 'Confirmation XYZ-123',
  order: 0,
  version: 1,
});
const stubItinerary = () => {
  const d = destination();
  const a = activityFor(d);
  mock.method(Destination, 'find', () => query([d]));
  mock.method(Activity, 'find', () => query([a]));
  return { d, a };
};

test('enableSharing makes a long random token and keeps it on a second call', async () => {
  const trip = fakeTrip();
  await enableSharing(trip);
  const first = trip.shareToken;

  assert.match(first, /^[A-Za-z0-9_-]{32}$/);
  assert.equal(trip.saved, 1);

  await enableSharing(trip);
  assert.equal(trip.shareToken, first);
  assert.equal(trip.saved, 1);
});

test('enableSharing with regenerate replaces the token', async () => {
  const trip = fakeTrip();
  await enableSharing(trip);
  const old = trip.shareToken;
  await enableSharing(trip, { regenerate: true });

  assert.notEqual(trip.shareToken, old);
  assert.equal(trip.saved, 2);
});

test('disableSharing removes the token, and does nothing when there is none', async () => {
  const trip = fakeTrip({ shareToken: 'x'.repeat(32) });
  await disableSharing(trip);
  assert.equal(trip.shareToken, undefined);
  assert.equal(trip.saved, 1);

  await disableSharing(trip);
  assert.equal(trip.saved, 1);
});

test('getSharedTrip rejects a malformed token without touching the database', async () => {
  const findOne = mock.method(Trip, 'findOne', () => query(null));
  for (const bad of ['', 'short', 'x'.repeat(31), `${'x'.repeat(31)}$`, undefined]) {
    await assert.rejects(getSharedTrip(bad), { statusCode: 404 });
  }
  assert.equal(findOne.mock.callCount(), 0);
});

test('getSharedTrip gives 404 for an unknown or turned-off token', async () => {
  mock.method(Trip, 'findOne', () => query(null));
  await assert.rejects(getSharedTrip('a'.repeat(32)), { statusCode: 404 });
});

test('the public view has no costs, notes, members, budget or invite code', async () => {
  const trip = fakeTrip({ shareToken: 'a'.repeat(32) });
  mock.method(Trip, 'findOne', () => query(trip));
  stubItinerary();

  const view = sharedTripView(await getSharedTrip('a'.repeat(32)));
  const text = JSON.stringify(view);

  assert.equal(view.title, 'Goa');
  assert.equal(view.activities[0].title, 'Amber Fort');
  for (const secret of [
    '750',
    'XYZ-123',
    'ABCD2345',
    'members',
    'budget',
    'ana@example.com',
  ]) {
    assert.equal(text.includes(secret), false, `${secret} must not be public`);
  }
  assert.equal('tripId' in view.destinations[0], false);
});

test('the member calendar includes notes and cost, the shared one does not', async () => {
  const trip = fakeTrip();
  stubItinerary();
  const full = (await buildTripCalendar(trip)).replace(/\r\n /g, '');
  assert.ok(full.includes('Confirmation XYZ-123'));
  assert.ok(full.includes('Planned cost: 750 INR'));

  const { d, a } = stubItinerary();
  const open = buildSharedCalendar({ trip, destinations: [d], activities: [a] });
  assert.ok(open.includes('SUMMARY:Amber Fort'));
  assert.equal(open.includes('XYZ-123'), false);
  assert.equal(open.includes('750'), false);
});
