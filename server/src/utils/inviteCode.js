import { randomBytes } from 'node:crypto';
import { INVITE_CODE_LENGTH } from '../config/constants.js';

// No 0/O/1/I so codes are easy to read and type
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export const generateInviteCode = () =>
  Array.from(randomBytes(INVITE_CODE_LENGTH), (b) => ALPHABET[b % ALPHABET.length]).join('');
