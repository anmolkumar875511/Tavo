import { AppError } from './AppError.js';
import { fromCents, toCents } from './money.js';

// Equal split in cents. Leftover cents go to the first people, so shares always add up exactly
export const equalSplit = (amount, userIds) => {
  const cents = toCents(amount);
  const base = Math.floor(cents / userIds.length);
  const extra = cents % userIds.length;
  return userIds.map((userId, i) => ({ userId, share: fromCents(base + (i < extra ? 1 : 0)) }));
};

// Turns the split a client sent into stored shares.
// No entries: equal among all members. Entries without amounts: equal among them. With amounts: custom.
export const resolveSplit = ({ amount, entries, memberIds }) => {
  const fail = (message) => {
    throw new AppError(message, 400, { splitAmong: message });
  };
  if (!entries?.length) return equalSplit(amount, memberIds);

  const ids = entries.map((e) => String(e.userId));
  if (new Set(ids).size !== ids.length) fail('Each person can appear only once');
  if (ids.some((id) => !memberIds.includes(id))) fail('Everyone in the split must be on this trip');

  const withAmount = entries.filter((e) => e.share !== undefined);
  if (withAmount.length === 0) return equalSplit(amount, ids);
  if (withAmount.length !== entries.length) fail('Give everyone an amount, or leave all blank');

  const total = entries.reduce((sum, e) => sum + toCents(e.share), 0);
  if (total !== toCents(amount)) {
    fail(`Shares add up to ${fromCents(total)} but the expense is ${amount}`);
  }
  return entries.map((e) => ({ userId: String(e.userId), share: fromCents(toCents(e.share)) }));
};
