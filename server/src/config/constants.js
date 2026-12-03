export const API_PREFIX = '/api/v1';
export const BCRYPT_ROUNDS = 10;
export const ROLES = Object.freeze({
  OWNER: 'owner',
  EDITOR: 'editor',
  VIEWER: 'viewer',
});

export const ROLE_RANK = Object.freeze({ viewer: 1, editor: 2, owner: 3 });
// The owner role is never handed out. A trip has one owner, its creator
export const ASSIGNABLE_ROLES = Object.freeze([ROLES.EDITOR, ROLES.VIEWER]);
export const CURRENCIES = Object.freeze([
  'INR',
  'USD',
  'EUR',
  'GBP',
  'JPY',
  'AUD',
  'CAD',
  'AED',
]);
export const INVITE_CODE_LENGTH = 8;
export const ACTIVITY_CATEGORIES = Object.freeze([
  'sightseeing',
  'food',
  'stay',
  'transport',
  'leisure',
  'other',
]);
export const EXPENSE_CATEGORIES = Object.freeze([
  'stay',
  'food',
  'transport',
  'activities',
  'other',
]);

// A proposal is an activity the group votes on. It joins the plan once approved
export const ACTIVITY_STATUS = Object.freeze({
  CONFIRMED: 'confirmed',
  PROPOSED: 'proposed',
});
export const VOTE = Object.freeze({ UP: 1, DOWN: -1 });
