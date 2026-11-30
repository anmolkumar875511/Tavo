import { asyncHandler } from '../utils/asyncHandler.js';
import * as authService from '../services/authService.js';
import { sessionView, userView } from '../views/userView.js';

export const register = asyncHandler(async (req, res) => {
  const { user, token } = await authService.register(req.body);
  res.status(201).json(sessionView(token, user));
});

export const login = asyncHandler(async (req, res) => {
  const { user, token } = await authService.login(req.body);
  res.json(sessionView(token, user));
});

export const me = asyncHandler(async (req, res) => {
  res.json({ user: userView(req.user) });
});
