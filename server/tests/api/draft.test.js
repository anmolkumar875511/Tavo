import '../helpers/setupEnv.js';
import '../helpers/setupNoLlmEnv.js';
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
const trip = fakeTrip({
  members: [
    { user: owner, role: 'owner' },
    { user: editor, role: 'editor' },
    { user: viewer, role: 'viewer' },
  ],
});
const as = (user) => signInAs(user);
const open = () => {
  mock.method(Trip, 'findById', () => query(trip));
  mock.method(Trip, 'findByIdAndUpdate', () => query({ version: 2 })); // the change log
  mock.method(Destination, 'find', () => query([]));
  mock.method(Activity, 'find', () => query([]));
};

const draftBody = (over = {}) => ({
  mode: 'plan',
  stops: [
    {
      name: 'Jaipur',
      lat: 26.91,
      lng: 75.79,
      arrivalDate: '2026-12-01T00:00:00.000Z',
      departureDate: '2026-12-03T00:00:00.000Z',
      activities: [
        {
          title: 'Amber Fort',
          category: 'sightseeing',
          start: '2026-12-01T10:00:00.000Z',
          end: '2026-12-01T12:00:00.000Z',
          cost: 500,
          notes: 'Iconic',
        },
      ],
    },
  ],
  ...over,
});

test('a viewer cannot make or apply a draft, a stranger gets 404', async () => {
  open();
  for (const path of ['draft', 'draft/apply']) {
    const blocked = await api.request(`/trips/${trip.id}/${path}`, {
      method: 'POST',
      token: as(viewer),
      body: path === 'draft' ? { prompt: 'Forts and food in Rajasthan' } : draftBody(),
    });
    assert.equal(blocked.status, 403, path);

    const hidden = await api.request(`/trips/${trip.id}/${path}`, {
      method: 'POST',
      token: as(stranger),
      body: {},
    });
    assert.equal(hidden.status, 404, path);
  }
});

test('the prompt must be 10 to 500 characters', async () => {
  open();
  for (const prompt of ['short', 'x'.repeat(501), '   ', undefined]) {
    const res = await api.request(`/trips/${trip.id}/draft`, {
      method: 'POST',
      token: as(editor),
      body: { prompt },
    });
    assert.equal(res.status, 400);
    assert.ok(res.body.details.prompt);
  }
});

test('without an LLM key the draft says so, with 503', async () => {
  open();
  const res = await api.request(`/trips/${trip.id}/draft`, {
    method: 'POST',
    token: as(editor),
    body: { prompt: 'Forts and food in Rajasthan' },
  });
  assert.equal(res.status, 503);
  assert.match(res.body.message, /not set up/);
});

test('applying needs a valid mode and stops, and unknown fields are ignored', async () => {
  open();
  const send = (body) =>
    api.request(`/trips/${trip.id}/draft/apply`, {
      method: 'POST',
      token: as(editor),
      body,
    });

  assert.equal((await send(draftBody({ mode: 'everything' }))).status, 400);
  assert.equal((await send(draftBody({ stops: [] }))).status, 400);
  assert.equal(
    (await send(draftBody({ stops: [{ ...draftBody().stops[0], lat: 999 }] }))).status,
    400,
  );
  const tooMany = Array.from({ length: 61 }, () => draftBody().stops[0].activities[0]);
  assert.equal(
    (await send(draftBody({ stops: [{ ...draftBody().stops[0], activities: tooMany }] })))
      .status,
    400,
  );
});

test('an editor applies a draft and gets back what was created', async () => {
  open();
  const created = [];
  mock.method(Destination, 'findOne', () => query(created.at(-1) ?? null));
  mock.method(Destination, 'create', async (doc) => {
    const made = { ...doc, _id: oid() };
    made.id = String(made._id);
    created.push(made);
    return made;
  });
  mock.method(Activity, 'findOne', () => query(null));
  const saved = [];
  mock.method(Activity, 'create', async (doc) => saved.push(doc));

  const body = draftBody({ mode: 'proposals' });
  body.stops[0].key = 's1'; // extra fields from the screen are ignored
  body.stops[0].activities[0].verified = true;

  const res = await api.request(`/trips/${trip.id}/draft/apply`, {
    method: 'POST',
    token: as(editor),
    body,
  });

  assert.equal(res.status, 201);
  assert.equal(res.body.activityCount, 1);
  assert.equal(res.body.destinations[0].name, 'Jaipur');
  assert.equal(saved[0].status, 'proposed');
  assert.equal('verified' in saved[0], false);
});

test('a draft outside the trip dates is refused with the field that is wrong', async () => {
  open();
  const body = draftBody();
  body.stops[0].departureDate = '2026-12-20T00:00:00.000Z';
  const res = await api.request(`/trips/${trip.id}/draft/apply`, {
    method: 'POST',
    token: as(editor),
    body,
  });
  assert.equal(res.status, 400);
  assert.equal(
    res.body.details['stops.0.departureDate'],
    'Must fall within the trip dates',
  );
});
