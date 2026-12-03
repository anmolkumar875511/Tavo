import './helpers/setupEnv.js';
import { after, afterEach, before, mock, test } from 'node:test';
import assert from 'node:assert/strict';
import { Activity } from '../src/models/Activity.js';
import { Expense } from '../src/models/Expense.js';
import { Settlement } from '../src/models/Settlement.js';
import { Trip } from '../src/models/Trip.js';
import { manageError } from '../src/utils/memberRules.js';
import { startApi, signInAs } from './helpers/api.js';
import { fakeTrip, fakeUser, query } from './helpers/fakes.js';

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
const path = (user) => `/trips/${trip.id}/members/${user.id}`;

// Every database call these routes make, replaced with fakes
const setup = ({ hasMoney = false } = {}) => {
  mock.method(Trip, 'findById', () => query(trip));
  mock.method(Trip, 'findByIdAndUpdate', () => query({ version: 2 }));
  const update = mock.method(Trip, 'updateOne', async () => ({ matchedCount: 1 }));
  const votes = mock.method(Activity, 'updateMany', async () => ({}));
  mock.method(Expense, 'exists', async () => (hasMoney ? { _id: 1 } : null));
  mock.method(Settlement, 'exists', async () => null);
  return { update, votes };
};

test('manageError protects the owner and unknown people', () => {
  const members = trip.members;
  assert.equal(manageError({ members, actorId: owner.id, targetId: editor.id }), null);
  assert.equal(
    manageError({ members, actorId: owner.id, targetId: owner.id }).status,
    400,
  );
  assert.equal(
    manageError({ members, actorId: owner.id, targetId: stranger.id }).status,
    404,
  );
});

test('the owner can make an editor a viewer, and their votes are cleared', async () => {
  const { update, votes } = setup();
  const res = await api.request(path(editor), {
    method: 'PATCH',
    token: signInAs(owner),
    body: { role: 'viewer' },
  });
  assert.equal(res.status, 200);
  assert.deepEqual(update.mock.calls[0].arguments[1], {
    $set: { 'members.$.role': 'viewer' },
  });
  assert.equal(votes.mock.callCount(), 1);
});

test('promoting a viewer keeps their votes alone', async () => {
  const { update, votes } = setup();
  const res = await api.request(path(viewer), {
    method: 'PATCH',
    token: signInAs(owner),
    body: { role: 'editor' },
  });
  assert.equal(res.status, 200);
  assert.equal(update.mock.callCount(), 1);
  assert.equal(votes.mock.callCount(), 0);
});

test('setting the same role changes nothing', async () => {
  const { update } = setup();
  const res = await api.request(path(editor), {
    method: 'PATCH',
    token: signInAs(owner),
    body: { role: 'editor' },
  });
  assert.equal(res.status, 200);
  assert.equal(update.mock.callCount(), 0);
});

test('nobody can be made owner, and the owner cannot change themselves', async () => {
  const { update } = setup();
  const token = signInAs(owner);
  const toOwner = await api.request(path(editor), {
    method: 'PATCH',
    token,
    body: { role: 'owner' },
  });
  const self = await api.request(path(owner), {
    method: 'PATCH',
    token,
    body: { role: 'viewer' },
  });
  assert.equal(toOwner.status, 400);
  assert.equal(self.status, 400);
  assert.equal(update.mock.callCount(), 0);
});

test('editors and viewers cannot manage members', async () => {
  const { update } = setup();
  for (const user of [editor, viewer]) {
    const token = signInAs(user);
    const change = await api.request(path(viewer), {
      method: 'PATCH',
      token,
      body: { role: 'editor' },
    });
    const remove = await api.request(path(viewer), { method: 'DELETE', token });
    assert.equal(change.status, 403);
    assert.equal(remove.status, 403);
  }
  assert.equal(update.mock.callCount(), 0);
});

test('managing someone who is not on the trip gives 404', async () => {
  setup();
  const res = await api.request(path(stranger), {
    method: 'DELETE',
    token: signInAs(owner),
  });
  assert.equal(res.status, 404);
});

test('the owner can remove a member who has no expenses', async () => {
  const { update, votes } = setup();
  const res = await api.request(path(viewer), {
    method: 'DELETE',
    token: signInAs(owner),
  });
  assert.equal(res.status, 200);
  assert.deepEqual(update.mock.calls[0].arguments[1].$pull.members.userId, viewer._id);
  assert.equal(votes.mock.callCount(), 1);
});

test('a member who is part of the expenses cannot be removed', async () => {
  const { update } = setup({ hasMoney: true });
  const res = await api.request(path(editor), {
    method: 'DELETE',
    token: signInAs(owner),
  });
  assert.equal(res.status, 409);
  assert.match(res.body.message, /viewer/);
  assert.equal(update.mock.callCount(), 0);
});
