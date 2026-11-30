import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { BCRYPT_ROUNDS } from '../config/constants.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';

const signToken = (userId) =>
  jwt.sign({ sub: userId }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });

export const register = async ({ name, email, password }) => {
  if (await User.exists({ email })) {
    throw new AppError('An account with this email already exists', 409, {
      email: 'Already in use',
    });
  }
  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  const user = await User.create({ name, email, passwordHash });
  return { user, token: signToken(user.id) };
};

export const login = async ({ email, password }) => {
  const user = await User.findOne({ email }).select('+passwordHash');
  const valid = user && (await bcrypt.compare(password, user.passwordHash));
  if (!valid) throw new AppError('Invalid email or password', 401);
  return { user, token: signToken(user.id) };
};

export const getUserFromToken = async (token) => {
  let payload;
  try {
    payload = jwt.verify(token, env.jwtSecret);
  } catch {
    throw new AppError('Session expired. Please log in again', 401);
  }
  const user = await User.findById(payload.sub);
  if (!user) throw new AppError('Account no longer exists', 401);
  return user;
};
