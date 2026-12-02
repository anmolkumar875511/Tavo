import '../helpers/setupEnv.js';
import { afterEach, mock, test } from 'node:test';
import assert from 'node:assert/strict';
import { Activity } from '../../src/models/Activity.js';
import { Destination } from '../../src/models/Destination.js';
import {
  addActivity,
  getItinerary,
  updateActivity,
} from '../../src/services/itineraryService.js';
import { getConflicts } from '../../src/services/conflictService.js';
import { approveProposal, castVote } from '../../src/services/voteService.js';
import { fakeTrip, fakeUser, oid, query } from '../helpers/fakes.js';

afterEach(() => mock.restoreAll());

const [owner, ed1, ed2, viewer] = ['Olu', 'Edi', 'Eda', 'Vik'].map((name) =>
  fakeUser({ name }),
);
const members = [
  { userId: owner, role: 'owner' },
  { userId: ed1, role: 'editor' },
  { userId: ed2, role: 'editor' },
  { userId: viewer, role: 'viewer' },
];
const trip = fakeTrip({
  members: [
    { user: owner, role: 'owner' },
    { user: ed1, role: 'editor' },
    { user: ed2, role: 'editor' },
    { user: viewer, role: 'viewer' },
  ],
});

const proposal = (overrides = {}) => {
  const activity = {
    _id: oid(),
    status: 'proposed',
    proposedBy: ed1._id,
    title: 'Rooftop dinner',
    cost: 1800,
    start: new Date('2026-12-02T19:30:00Z'),
    end: new Date('2026-12-02T21:00:00Z'),
    votes: [{ userId: ed1._id, value: 1 }],
    version: 1,
    saved: 0,
    async save() {
      activity.saved += 1;
      return activity;
    },
    ...overrides,
  };
  return activity;
};

test('a vote replaces the voter’s old vote, and does not touch the version', async () => {
  const activity = proposal();
  const calls = [];
  mock.method(Activity, 'updateOne', async (filter, update) => calls.push(update));
  mock.method(Activity, 'findById', async () => activity);

  await castVote(activity, ed2._id, -1);

  assert.deepEqual(calls[0], { $pull: { votes: { userId: ed2._id } } });
  assert.deepEqual(calls[1], { $push: { votes: { userId: ed2._id, value: -1 } } });
  assert.equal(activity.version, 1);
});

test('a vote of 0 only takes the vote back', async () => {
  const activity = proposal();
  const calls = [];
  mock.method(Activity, 'updateOne', async (filter, update) => calls.push(update));
  mock.method(Activity, 'findById', async () => activity);

  await castVote(activity, ed1._id, 0);

  assert.equal(calls.length, 1);
  assert.ok(calls[0].$pull);
});

test('an activity already in the plan cannot be voted on or approved', async () => {
  const done = proposal({ status: 'confirmed' });
  const updateOne = mock.method(Activity, 'updateOne', async () => {});

  await assert.rejects(castVote(done, ed1._id, 1), { statusCode: 409 });
  await assert.rejects(approveProposal(done, { role: 'owner', members }), {
    statusCode: 409,
  });
  assert.equal(updateOne.mock.callCount(), 0);
});

test('an editor cannot approve before a majority, the owner always can', async () => {
  // 3 voters (owner + 2 editors), so 2 yes votes are needed. Only the proposer said yes
  const activity = proposal();
  await assert.rejects(approveProposal(activity, { role: 'editor', members }), {
    statusCode: 403,
    message: /Needs 2 yes votes/,
  });
  assert.equal(activity.status, 'proposed');

  await approveProposal(activity, { role: 'owner', members });
  assert.equal(activity.status, 'confirmed');
  assert.equal(activity.version, 2);
  assert.equal(activity.saved, 1);
});

test('an editor can approve once the group has said yes', async () => {
  const activity = proposal({
    votes: [
      { userId: ed1._id, value: 1 },
      { userId: ed2._id, value: 1 },
    ],
  });
  await approveProposal(activity, { role: 'editor', members });
  assert.equal(activity.status, 'confirmed');
});

test('a viewer’s vote would not count, because viewers cannot approve either', async () => {
  const activity = proposal({ votes: [{ userId: viewer._id, value: 1 }] });
  await assert.rejects(approveProposal(activity, { role: 'viewer', members }), {
    statusCode: 403,
  });
});

test('a new proposal records who proposed it, and starts with their yes vote', async () => {
  mock.method(Destination, 'findOne', () => query({ _id: oid() }));
  mock.method(Activity, 'findOne', () => query(null));
  let created;
  mock.method(Activity, 'create', async (doc) => (created = doc));

  await addActivity(
    trip,
    {
      destinationId: oid(),
      title: 'Zipline',
      start: new Date('2026-12-02T10:00:00Z'),
      status: 'proposed',
    },
    ed1.id,
  );

  assert.equal(created.status, 'proposed');
  assert.equal(created.proposedBy, ed1.id);
  assert.deepEqual(created.votes, [{ userId: ed1.id, value: 1 }]);
});

test('a normal activity has no proposer and no votes', async () => {
  mock.method(Destination, 'findOne', () => query({ _id: oid() }));
  mock.method(Activity, 'findOne', () => query(null));
  let created;
  mock.method(Activity, 'create', async (doc) => (created = doc));

  await addActivity(
    trip,
    {
      destinationId: oid(),
      title: 'Lunch',
      start: new Date('2026-12-02T13:00:00Z'),
      status: 'confirmed',
    },
    ed1.id,
  );

  assert.equal('proposedBy' in created, false);
  assert.equal('votes' in created, false);
});

test('editing what people voted on clears the votes, except the proposer’s yes', async () => {
  const activity = proposal({
    votes: [
      { userId: ed1._id, value: 1 },
      { userId: ed2._id, value: -1 },
      { userId: owner._id, value: 1 },
    ],
  });
  await updateActivity(activity, trip, { title: 'Sunset skydiving' });
  assert.deepEqual(activity.votes, [{ userId: ed1._id, value: 1 }]);
});

test('editing only the notes keeps every vote', async () => {
  const votes = [
    { userId: ed1._id, value: 1 },
    { userId: ed2._id, value: -1 },
  ];
  const activity = proposal({ votes });
  await updateActivity(activity, trip, { notes: 'Window table' });
  assert.equal(activity.votes, votes);
});

test('getItinerary can leave proposals out, and keeps old activities with no status', async () => {
  mock.method(Destination, 'find', () => query([]));
  const find = mock.method(Activity, 'find', () => query([]));

  await getItinerary(trip._id);
  assert.equal('status' in find.mock.calls[0].arguments[0], false);

  await getItinerary(trip._id, { confirmedOnly: true });
  assert.deepEqual(find.mock.calls[1].arguments[0].status, { $ne: 'proposed' });
});

test('conflict detection ignores proposals', async () => {
  mock.method(Destination, 'find', () => query([]));
  const find = mock.method(Activity, 'find', () => query([]));
  await getConflicts(trip._id);
  assert.deepEqual(find.mock.calls[0].arguments[0].status, { $ne: 'proposed' });
});
