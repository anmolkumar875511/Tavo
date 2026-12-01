import '../helpers/setupEnv.js';
import { after, afterEach, before, mock, test } from 'node:test';
import assert from 'node:assert/strict';
import { Expense } from '../../src/models/Expense.js';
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
const openTrip = () => mock.method(Trip, 'findById', () => query(trip));

test('listing trips returns only what the view exposes', async () => {
  mock.method(Trip, 'find', () => query([trip]));
  const res = await api.request('/trips', { token: as(owner) });

  assert.equal(res.status, 200);
  assert.equal(res.body[0].myRole, 'owner');
  assert.equal(res.body[0].inviteCode, trip.inviteCode);
  assert.equal(res.body[0].members.length, 3);
  assert.equal('passwordHash' in res.body[0].members[0], false);
});

test('creating a trip checks the fields and the dates', async () => {
  const token = as(owner);
  const empty = await api.request('/trips', {
    method: 'POST',
    token,
    body: { title: '' },
  });
  assert.equal(empty.status, 400);
  assert.ok(empty.body.details.title);

  const backwards = await api.request('/trips', {
    method: 'POST',
    token,
    body: { title: 'Goa', startDate: '2026-12-05', endDate: '2026-12-01' },
  });
  assert.equal(backwards.status, 400);
  assert.ok(backwards.body.details.endDate);
});

test('a stranger gets 404 for a trip, as if it did not exist', async () => {
  openTrip();
  const res = await api.request(`/trips/${trip.id}`, { token: as(stranger) });
  assert.equal(res.status, 404);
});

test('a viewer can read a trip but never sees the invite code', async () => {
  openTrip();
  const res = await api.request(`/trips/${trip.id}`, { token: as(viewer) });
  assert.equal(res.status, 200);
  assert.equal(res.body.myRole, 'viewer');
  assert.equal(res.body.inviteCode, undefined);
});

test('only the owner can edit or delete a trip', async () => {
  openTrip();
  const token = as(editor);
  const edit = await api.request(`/trips/${trip.id}`, {
    method: 'PATCH',
    token,
    body: { title: 'New name' },
  });
  const remove = await api.request(`/trips/${trip.id}`, { method: 'DELETE', token });
  assert.equal(edit.status, 403);
  assert.equal(remove.status, 403);
});

test('a viewer cannot add expenses, an editor can', async () => {
  openTrip();
  mock.method(Trip, 'findByIdAndUpdate', () => query({ version: 2 }));
  mock.method(Expense, 'create', async (doc) => ({
    _id: oid(),
    version: 1,
    createdAt: new Date(),
    ...doc,
  }));
  const body = { title: 'Taxi', amount: 450, date: '2026-12-02' };

  const denied = await api.request(`/trips/${trip.id}/expenses`, {
    method: 'POST',
    token: as(viewer),
    body,
  });
  assert.equal(denied.status, 403);

  const created = await api.request(`/trips/${trip.id}/expenses`, {
    method: 'POST',
    token: as(editor),
    body,
  });
  assert.equal(created.status, 201);
  assert.equal(created.body.paidBy, editor.id);
  assert.equal(created.body.splitAmong.length, 3);
  assert.equal(
    created.body.splitAmong.reduce((sum, s) => sum + s.share, 0),
    450,
  );
});

test('expense input is validated before anything is saved', async () => {
  openTrip();
  const create = mock.method(Expense, 'create', async () => ({}));
  const res = await api.request(`/trips/${trip.id}/expenses`, {
    method: 'POST',
    token: as(editor),
    body: { title: '', amount: -5, date: 'tomorrow-ish' },
  });
  assert.equal(res.status, 400);
  assert.deepEqual(Object.keys(res.body.details).sort(), ['amount', 'date', 'title']);
  assert.equal(create.mock.callCount(), 0);
});

test('joining needs an 8 character code and a real trip', async () => {
  const token = as(stranger);
  const short = await api.request('/trips/join', {
    method: 'POST',
    token,
    body: { inviteCode: 'ABC' },
  });
  assert.equal(short.status, 400);

  mock.method(Trip, 'findOne', () => query(null));
  const unknown = await api.request('/trips/join', {
    method: 'POST',
    token,
    body: { inviteCode: 'ZZZZZZZZ' },
  });
  assert.equal(unknown.status, 404);
});
