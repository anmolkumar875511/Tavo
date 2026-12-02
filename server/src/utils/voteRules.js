import { ACTIVITY_STATUS, ROLES, ROLE_RANK, VOTE } from '../config/constants.js';

// Pure rules for voting on proposed activities. No database.

// Viewers watch. Editors and the owner vote
export const eligibleVoters = (members) =>
  members.filter((m) => ROLE_RANK[m.role] >= ROLE_RANK[ROLES.EDITOR]).length;

// A proposal passes when more than half of the voters said yes
export const tallyVotes = (votes = [], eligible = 1) => {
  const yes = votes.filter((v) => v.value === VOTE.UP).length;
  const no = votes.filter((v) => v.value === VOTE.DOWN).length;
  const needed = Math.floor(eligible / 2) + 1;
  return { yes, no, needed, passing: yes >= needed };
};

// The owner can approve any time. An editor can approve once the group has said yes
export const canApprove = (role, tally) =>
  role === ROLES.OWNER || (role === ROLES.EDITOR && tally.passing);

export const isProposal = (activity) => activity.status === ACTIVITY_STATUS.PROPOSED;

// The proposer counts as a yes from the start
export const openingVotes = (proposerId) =>
  proposerId ? [{ userId: proposerId, value: VOTE.UP }] : [];

const sameTime = (a, b) =>
  a == null || b == null ? a == b : new Date(a).getTime() === new Date(b).getTime();

// If what people voted on changes, old votes no longer mean the same thing
export const changesProposal = (activity, changes) =>
  (changes.title !== undefined && changes.title !== activity.title) ||
  (changes.cost !== undefined && changes.cost !== activity.cost) ||
  (changes.start !== undefined && !sameTime(changes.start, activity.start)) ||
  (changes.end !== undefined && !sameTime(changes.end, activity.end));
