import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../utils/AppError.js';
import { getUserFromToken } from '../services/authService.js';

export const auth = asyncHandler(async (req, _res, next) => {
  const [scheme, token] = (req.headers.authorization ?? '').split(' ');
  if (scheme !== 'Bearer' || !token) throw new AppError('Please log in to continue', 401);
  req.user = await getUserFromToken(token);
  next();
});
