import '../helpers/setupEnv.js';
import { after, afterEach, before, mock, test } from 'node:test';
import assert from 'node:assert/strict';
import { Activity } from '../../src/models/Activity.js';
import { Destination } from '../../src/models/Destination.js';
import { Trip } from '../../src/models/Trip.js';
import { startApi, signInAs } from '../helpers/api.js';
import { fakeTrip, fakeUser, oid, query } from '../helpers/fakes.js';

let api;
before(async () => {
  api = await startApi();
});
after(() => api.close());
afterEach(() => mock.restoreAll());

const [owner, editor, viewer, stranger] = ['Olu', 'Edi', 'Vik', 'Sam'].map((name) =>
  fakeUser({ name }),
);
const makeTrip = (overrides) =>
  fakeTrip({
    members: [
      { user: owner, role: 'owner' },
      { user: editor, role: 'editor' },
      { user: viewer, role: 'viewer' },
    ],
    ...overrides,
  });
const openTrip = (trip) => mock.method(Trip, 'findById', () => query(trip));
const as = (user) => signInAs(user);

const stubItinerary = () => {
  const tripId = oid();
  const d = {
    _id: oid(),
    tripId,
    name: 'Jaipur',
    lat: 26.9,
    lng: 75.8,
    order: 0,
    arrivalDate: new Date('2026-12-01T00:00:00Z'),
    departureDate: new Date('2026-12-03T00:00:00Z'),
    version: 1,
  };
  const a = {
    _id: oid(),
    tripId,
    destinationId: d._id,
    title: 'Amber Fort',
    category: 'sightseeing',
    start: new Date('2026-12-02T09:00:00Z'),
    end: null,
    cost: 750,
    notes: 'Confirmation XYZ-123',
    order: 0,
    version: 1,
  };
  mock.method(Destination, 'find', () => query([d]));
  mock.method(Activity, 'find', () => query([a]));
};

test('only the owner can turn sharing on or off', async () => {
  const trip = makeTrip();
  openTrip(trip);

  for (const user of [editor, viewer]) {
    const res = await api.request(`/trips/${trip.id}/share`, {
      method: 'POST',
      token: as(user),
      body: {},
    });
    assert.equal(res.status, 403);
  }
  const off = await api.request(`/trips/${trip.id}/share`, {
    method: 'DELETE',
    token: as(editor),
  });
  assert.equal(off.status, 403);
  assert.equal(trip.saved, 0);
});

test('the owner gets a share token, and nobody else sees it', async () => {
  const trip = makeTrip();
  openTrip(trip);

  const on = await api.request(`/trips/${trip.id}/share`, {
    method: 'POST',
    token: as(owner),
    body: {},
  });
  assert.equal(on.status, 200);
  assert.match(on.body.shareToken, /^[A-Za-z0-9_-]{32}$/);

  const asEditor = await api.request(`/trips/${trip.id}`, { token: as(editor) });
  assert.equal('shareToken' in asEditor.body, false);

  const off = await api.request(`/trips/${trip.id}/share`, {
    method: 'DELETE',
    token: as(owner),
  });
  assert.equal(off.status, 200);
  assert.equal(off.body.shareToken, null);
});

test('regenerate must be a boolean', async () => {
  const trip = makeTrip();
  openTrip(trip);
  const res = await api.request(`/trips/${trip.id}/share`, {
    method: 'POST',
    token: as(owner),
    body: { regenerate: 'yes' },
  });
  assert.equal(res.status, 400);
});

test('a viewer can download the calendar, a stranger gets 404', async () => {
  const trip = makeTrip();
  openTrip(trip);
  stubItinerary();

  const ok = await api.request(`/trips/${trip.id}/calendar.ics`, { token: as(viewer) });
  assert.equal(ok.status, 200);
  assert.match(ok.headers.get('content-type'), /text\/calendar/);
  assert.match(ok.headers.get('content-disposition'), /goa\.ics/);
  assert.ok(ok.body.startsWith('BEGIN:VCALENDAR'));
  assert.ok(ok.body.includes('SUMMARY:Amber Fort'));
  assert.ok(ok.body.replace(/\r\n /g, '').includes('XYZ-123'));

  const hidden = await api.request(`/trips/${trip.id}/calendar.ics`, {
    token: as(stranger),
  });
  assert.equal(hidden.status, 404);
});

test('the public link needs no login and shows only the safe fields', async () => {
  const token = 'q'.repeat(32);
  const trip = makeTrip({ shareToken: token });
  mock.method(Trip, 'findOne', () => query(trip));
  stubItinerary();

  const res = await api.request(`/public/trips/${token}`);
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('cache-control'), 'no-store');
  assert.equal(res.body.title, 'Goa');
  assert.equal(res.body.activities[0].title, 'Amber Fort');

  const text = JSON.stringify(res.body);
  for (const secret of ['750', 'XYZ-123', 'ABCD2345', 'members', 'budget', 'email']) {
    assert.equal(text.includes(secret), false, `${secret} must not be public`);
  }
});

test('the public calendar hides notes and costs', async () => {
  const token = 'q'.repeat(32);
  mock.method(Trip, 'findOne', () => query(makeTrip({ shareToken: token })));
  stubItinerary();

  const res = await api.request(`/public/trips/${token}/calendar.ics`);
  assert.equal(res.status, 200);
  assert.match(res.headers.get('content-type'), /text\/calendar/);
  assert.ok(res.body.includes('SUMMARY:Amber Fort'));
  assert.equal(res.body.includes('XYZ-123'), false);
  assert.equal(res.body.includes('750'), false);
});

test('a bad or turned-off token is a plain 404', async () => {
  const findOne = mock.method(Trip, 'findOne', () => query(null));

  const junk = await api.request('/public/trips/not-a-token');
  assert.equal(junk.status, 404);
  assert.equal(findOne.mock.callCount(), 0);

  const gone = await api.request(`/public/trips/${'z'.repeat(32)}`);
  assert.equal(gone.status, 404);
  assert.equal(findOne.mock.callCount(), 1);
});
