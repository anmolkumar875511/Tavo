import { randomBytes } from 'node:crypto';

// 24 random bytes = 192 bits. Too long to guess, so the link itself is the key
const TOKEN_BYTES = 24;
const TOKEN_PATTERN = /^[A-Za-z0-9_-]{32}$/;

export const generateShareToken = () => randomBytes(TOKEN_BYTES).toString('base64url');

// Checked before any database lookup, so junk in the URL never reaches Mongo
export const isShareToken = (value) =>
  typeof value === 'string' && TOKEN_PATTERN.test(value);
