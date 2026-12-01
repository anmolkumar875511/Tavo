import { fromCents } from '../utils/money.js';

export const settlementView = (s) => ({
  id: s._id.toString(),
  fromUserId: s.fromUserId.toString(),
  toUserId: s.toUserId.toString(),
  amount: s.amount,
  settledBy: s.settledBy.toString(),
  settledAt: s.settledAt,
});

export const settlementStateView = ({ balances, payments, settled }) => ({
  balances: [...balances].map(([userId, cents]) => ({ userId, amount: fromCents(cents) })),
  payments,
  settled: settled.map(settlementView),
  allSettled: payments.length === 0,
});
