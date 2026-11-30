import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../utils/AppError.js';
import { getTripForMember, hasRole } from '../services/tripService.js';

// Loads the trip, checks the caller's role, and sets req.trip and req.role
export const requireRole = (minimum) =>
  asyncHandler(async (req, _res, next) => {
    const { trip, role } = await getTripForMember(req.params.id, req.user.id);
    if (!hasRole(role, minimum)) {
      throw new AppError(`Only ${minimum}s can do this`, 403);
    }
    req.trip = trip;
    req.role = role;
    next();
  });
