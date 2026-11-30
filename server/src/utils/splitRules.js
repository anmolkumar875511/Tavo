import { fromCents, toCents } from './money.js';

// Equal split in cents. Leftover cents go to the first people, so shares always add up exactly
export const equalSplit = (amount, userIds) => {
  const cents = toCents(amount);
  const base = Math.floor(cents / userIds.length);
  const extra = cents % userIds.length;
  return userIds.map((userId, i) => ({ userId, share: fromCents(base + (i < extra ? 1 : 0)) }));
};
