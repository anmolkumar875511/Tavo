export const isProposal = (activity) => activity.status === 'proposed';

// 1 (yes), -1 (no) or 0 (not voted yet)
export const myVoteOf = (activity, userId) =>
  activity.votes?.find((v) => v.userId === userId)?.value ?? 0;

const nameOf = (members, userId) =>
  members.find((m) => m.userId === userId)?.name ?? 'Someone';

export const votersLabel = (activity, members, value) => {
  const names = (activity.votes ?? [])
    .filter((v) => v.value === value)
    .map((v) => nameOf(members, v.userId));
  return names.length ? names.join(', ') : 'No one yet';
};

export const proposerName = (activity, members) =>
  activity.proposedBy ? nameOf(members, activity.proposedBy) : null;

// Open proposals this person has not voted on yet
export const awaitingVoteCount = (activities, userId) =>
  activities.filter((a) => isProposal(a) && myVoteOf(a, userId) === 0).length;
