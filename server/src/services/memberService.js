import { Activity } from '../models/Activity.js';
import { Expense } from '../models/Expense.js';
import { Settlement } from '../models/Settlement.js';
import { Trip } from '../models/Trip.js';
import { AppError } from '../utils/AppError.js';
import { losesVote, manageError, memberOf } from '../utils/memberRules.js';

const assertManageable = (trip, actorId, targetId) => {
  const error = manageError({ members: trip.members, actorId, targetId });
  if (error) throw new AppError(error.message, error.status);
  return memberOf(trip.members, targetId);
};

const clearVotes = (tripId, userId) =>
  Activity.updateMany(
    { tripId, 'votes.userId': userId },
    { $pull: { votes: { userId } } },
  );

// Targeting the array element in the query keeps this safe if the member was removed a moment ago
export const changeRole = async (trip, actorId, targetId, role) => {
  const target = assertManageable(trip, actorId, targetId);
  if (target.role === role) return { target, changed: false };

  const result = await Trip.updateOne(
    { _id: trip._id, 'members.userId': target.userId._id ?? target.userId },
    { $set: { 'members.$.role': role } },
  );
  if (!result.matchedCount) throw new AppError('This person is not on the trip', 404);
  if (losesVote(role)) await clearVotes(trip._id, targetId);
  return { target, changed: true };
};

// Money must stay balanced, so people who paid or share a cost cannot vanish from the trip
const hasMoneyOnTrip = async (tripId, userId) => {
  const [expense, settlement] = await Promise.all([
    Expense.exists({
      tripId,
      $or: [{ paidBy: userId }, { 'splitAmong.userId': userId }],
    }),
    Settlement.exists({ tripId, $or: [{ fromUserId: userId }, { toUserId: userId }] }),
  ]);
  return Boolean(expense || settlement);
};

export const removeMember = async (trip, actorId, targetId) => {
  const target = assertManageable(trip, actorId, targetId);
  if (await hasMoneyOnTrip(trip._id, targetId)) {
    throw new AppError(
      `${target.userId.name ?? 'This person'} is part of the trip expenses. Make them a viewer instead`,
      409,
    );
  }
  await Trip.updateOne(
    { _id: trip._id },
    { $pull: { members: { userId: target.userId._id ?? target.userId } } },
  );
  await clearVotes(trip._id, targetId);
  return target;
};
