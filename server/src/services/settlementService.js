import { Expense } from '../models/Expense.js';
import { Settlement } from '../models/Settlement.js';
import { AppError } from '../utils/AppError.js';
import { toCents } from '../utils/money.js';
import { computeBalances, suggestPayments } from '../utils/settlementRules.js';

const memberIds = (trip) =>
  trip.members.filter((m) => m.userId).map((m) => String(m.userId._id ?? m.userId));

export const getSettlementState = async (trip) => {
  const [expenses, settled] = await Promise.all([
    Expense.find({ tripId: trip._id }),
    Settlement.find({ tripId: trip._id }).sort('-settledAt'),
  ]);
  const balances = computeBalances({ expenses, settlements: settled, memberIds: memberIds(trip) });
  return { balances, payments: suggestPayments(balances), settled };
};

// Only a payment the app currently suggests can be recorded, so books never drift
export const recordPayment = async (trip, user, { fromUserId, toUserId, amount }) => {
  const { payments } = await getSettlementState(trip);
  const match = payments.find(
    (p) =>
      p.fromUserId === fromUserId && p.toUserId === toUserId && toCents(p.amount) === toCents(amount),
  );
  if (!match) throw new AppError('Balances changed. Refresh to see the latest payments', 409);

  return Settlement.create({
    tripId: trip._id,
    fromUserId,
    toUserId,
    amount: match.amount,
    settledBy: user.id,
  });
};

export const undoPayment = (settlement) => settlement.deleteOne();
