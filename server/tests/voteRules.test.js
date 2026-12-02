import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  canApprove,
  changesProposal,
  eligibleVoters,
  openingVotes,
  tallyVotes,
} from '../src/utils/voteRules.js';

const up = (userId) => ({ userId, value: 1 });
const down = (userId) => ({ userId, value: -1 });

test('only editors and the owner can vote, viewers cannot', () => {
  const members = [
    { role: 'owner' },
    { role: 'editor' },
    { role: 'editor' },
    { role: 'viewer' },
  ];
  assert.equal(eligibleVoters(members), 3);
});

test('a majority is more than half of the voters', () => {
  assert.equal(tallyVotes([], 1).needed, 1);
  assert.equal(tallyVotes([], 2).needed, 2);
  assert.equal(tallyVotes([], 3).needed, 2);
  assert.equal(tallyVotes([], 4).needed, 3);
});

test('tally counts yes and no, and says when it is passing', () => {
  assert.deepEqual(tallyVotes([up('a'), down('b')], 3), {
    yes: 1,
    no: 1,
    needed: 2,
    passing: false,
  });
  assert.deepEqual(tallyVotes([up('a'), up('b'), down('c')], 3), {
    yes: 2,
    no: 1,
    needed: 2,
    passing: true,
  });
  assert.equal(tallyVotes(undefined, 3).yes, 0);
});

test('the owner approves any time, an editor only when it is passing, a viewer never', () => {
  const passing = { passing: true };
  const open = { passing: false };
  assert.ok(canApprove('owner', open));
  assert.ok(canApprove('editor', passing));
  assert.equal(canApprove('editor', open), false);
  assert.equal(canApprove('viewer', passing), false);
});

test('the proposer starts with a yes vote', () => {
  assert.deepEqual(openingVotes('u1'), [{ userId: 'u1', value: 1 }]);
  assert.deepEqual(openingVotes(null), []);
});

test('changing the title, cost or times resets votes, changing notes does not', () => {
  const activity = {
    title: 'Dinner',
    cost: 500,
    start: new Date('2026-12-02T19:00:00Z'),
    end: null,
  };
  assert.ok(changesProposal(activity, { title: 'Skydiving' }));
  assert.ok(changesProposal(activity, { cost: 900 }));
  assert.ok(changesProposal(activity, { start: new Date('2026-12-02T20:00:00Z') }));
  assert.ok(changesProposal(activity, { end: new Date('2026-12-02T21:00:00Z') }));

  assert.equal(changesProposal(activity, { notes: 'Window seat' }), false);
  assert.equal(changesProposal(activity, { title: 'Dinner', cost: 500 }), false);
  assert.equal(
    changesProposal(activity, { start: new Date('2026-12-02T19:00:00Z'), end: null }),
    false,
  );
});
