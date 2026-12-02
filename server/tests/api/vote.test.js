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

const [owner, editor, other, viewer, stranger] = ['Olu', 'Edi', 'Eda', 'Vik', 'Sam'].map(
  (name) => fakeUser({ name }),
);
const trip = fakeTrip({
  members: [
    { user: owner, role: 'owner' },
    { user: editor, role: 'editor' },
    { user: other, role: 'editor' },
    { user: viewer, role: 'viewer' },
  ],
});
const as = (user) => signInAs(user);

const proposal = (overrides = {}) => {
  const activity = {
    _id: oid(),
    tripId: trip._id,
    destinationId: oid(),
    title: 'Rooftop dinner',
    category: 'food',
    start: new Date('2026-12-02T19:30:00Z'),
    end: null,
    cost: 1800,
    notes: '',
    order: 0,
    status: 'proposed',
    proposedBy: other._id,
    votes: [{ userId: other._id, value: 1 }],
    version: 1,
    async save() {
      return activity;
    },
    ...overrides,
  };
  return activity;
};

// Changes tell the trip room about themselves, which writes to the trip. No database here, so fake it
const stubChangeLog = () =>
  mock.method(Trip, 'findByIdAndUpdate', () => query({ version: 2 }));

// Opens the activity for the role check, and the trip it belongs to
const open = (activity) => {
  stubChangeLog();
  mock.method(Activity, 'findById', (id) =>
    query(String(id) === String(activity._id) ? activity : null),
  );
  mock.method(Trip, 'findById', () => query(trip));
};

test('an editor votes, and gets back the new tally', async () => {
  const activity = proposal();
  open(activity);
  mock.method(Activity, 'updateOne', async (_f, update) => {
    if (update.$push) activity.votes.push(update.$push.votes);
    if (update.$pull)
      activity.votes = activity.votes.filter(
        (v) => v.userId !== update.$pull.votes.userId,
      );
  });

  const res = await api.request(`/activities/${activity._id}/vote`, {
    method: 'PUT',
    token: as(editor),
    body: { value: 1 },
  });

  assert.equal(res.status, 200);
  assert.equal(res.body.status, 'proposed');
  assert.deepEqual(res.body.tally, { yes: 2, no: 0, needed: 2, passing: true });
  assert.equal(res.body.canApprove, true); // an editor can approve once it is passing
  assert.equal(res.body.votes.length, 2);
});

test('a viewer cannot vote, a stranger gets 404', async () => {
  const activity = proposal();
  open(activity);
  const url = `/activities/${activity._id}/vote`;

  const blocked = await api.request(url, {
    method: 'PUT',
    token: as(viewer),
    body: { value: 1 },
  });
  assert.equal(blocked.status, 403);

  const hidden = await api.request(url, {
    method: 'PUT',
    token: as(stranger),
    body: { value: 1 },
  });
  assert.equal(hidden.status, 404);
});

test('a vote must be 1, -1 or 0', async () => {
  const activity = proposal();
  open(activity);
  for (const value of [2, 'yes', null]) {
    const res = await api.request(`/activities/${activity._id}/vote`, {
      method: 'PUT',
      token: as(editor),
      body: { value },
    });
    assert.equal(res.status, 400);
  }
});

test('an editor cannot approve early, the owner can', async () => {
  const activity = proposal();
  open(activity);
  const url = `/activities/${activity._id}/approve`;

  const early = await api.request(url, { method: 'POST', token: as(editor) });
  assert.equal(early.status, 403);
  assert.equal(activity.status, 'proposed');

  const done = await api.request(url, { method: 'POST', token: as(owner) });
  assert.equal(done.status, 200);
  assert.equal(done.body.status, 'confirmed');
  assert.equal('tally' in done.body, false);
});

test('creating a proposal records the proposer, and tells everyone it was proposed', async () => {
  stubChangeLog();
  mock.method(Trip, 'findById', () => query(trip));
  mock.method(Destination, 'findOne', () => query({ _id: oid() }));
  mock.method(Activity, 'findOne', () => query(null));
  let saved;
  mock.method(Activity, 'create', async (doc) => {
    saved = doc;
    return { ...doc, _id: oid(), tripId: trip._id, version: 1 };
  });

  const res = await api.request(`/trips/${trip.id}/activities`, {
    method: 'POST',
    token: as(editor),
    body: {
      destinationId: String(oid()),
      title: 'Zipline',
      start: '2026-12-02T10:00:00.000Z',
      status: 'proposed',
    },
  });

  assert.equal(res.status, 201);
  assert.equal(saved.proposedBy, editor.id);
  assert.equal(res.body.status, 'proposed');
  assert.equal(res.body.tally.yes, 1);
  assert.equal(res.body.tally.needed, 2);
  assert.equal(res.body.canApprove, false); // 1 of 2 needed, so an editor cannot approve yet
});

test('a client cannot set the proposer or the votes itself', async () => {
  stubChangeLog();
  mock.method(Trip, 'findById', () => query(trip));
  mock.method(Destination, 'findOne', () => query({ _id: oid() }));
  mock.method(Activity, 'findOne', () => query(null));
  let saved;
  mock.method(Activity, 'create', async (doc) => {
    saved = doc;
    return { ...doc, _id: oid(), tripId: trip._id, version: 1 };
  });

  await api.request(`/trips/${trip.id}/activities`, {
    method: 'POST',
    token: as(editor),
    body: {
      destinationId: String(oid()),
      title: 'Zipline',
      start: '2026-12-02T10:00:00.000Z',
      status: 'proposed',
      proposedBy: stranger.id,
      votes: [
        { userId: stranger.id, value: 1 },
        { userId: other.id, value: 1 },
      ],
    },
  });

  assert.equal(saved.proposedBy, editor.id);
  assert.deepEqual(saved.votes, [{ userId: editor.id, value: 1 }]);
});

test('the itinerary lists proposals with their tally for every member', async () => {
  const activity = proposal();
  mock.method(Trip, 'findById', () => query(trip));
  mock.method(Destination, 'find', () => query([]));
  mock.method(Activity, 'find', () => query([activity]));

  const res = await api.request(`/trips/${trip.id}/itinerary`, { token: as(viewer) });
  assert.equal(res.status, 200);
  assert.equal(res.body.activities[0].status, 'proposed');
  assert.deepEqual(res.body.activities[0].tally, {
    yes: 1,
    no: 0,
    needed: 2,
    passing: false,
  });
  assert.equal(res.body.activities[0].canApprove, false); // a viewer never approves
});
