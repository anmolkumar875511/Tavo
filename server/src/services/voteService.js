import { ACTIVITY_STATUS } from '../config/constants.js';
import { Activity } from '../models/Activity.js';
import { AppError } from '../utils/AppError.js';
import {
  canApprove,
  eligibleVoters,
  isProposal,
  tallyVotes,
} from '../utils/voteRules.js';

const assertProposal = (activity) => {
  if (!isProposal(activity)) {
    throw new AppError('This activity is already in the plan, so it has no vote', 409);
  }
};

// Each person only ever changes their own vote, so two people voting at once never clash.
// That is why this does not touch the activity version (open edit forms stay valid)
export const castVote = async (activity, userId, value) => {
  assertProposal(activity);
  await Activity.updateOne({ _id: activity._id }, { $pull: { votes: { userId } } });
  if (value !== 0) {
    await Activity.updateOne(
      { _id: activity._id },
      { $push: { votes: { userId, value } } },
    );
  }
  return Activity.findById(activity._id);
};

// Moves a proposal into the plan
export const approveProposal = async (activity, { role, members }) => {
  assertProposal(activity);
  const tally = tallyVotes(activity.votes, eligibleVoters(members));
  if (!canApprove(role, tally)) {
    throw new AppError(
      `Needs ${tally.needed} yes votes before an editor can approve. The owner can approve any time`,
      403,
    );
  }
  activity.status = ACTIVITY_STATUS.CONFIRMED;
  activity.version += 1;
  return activity.save();
};
