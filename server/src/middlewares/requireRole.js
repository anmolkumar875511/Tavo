import mongoose from 'mongoose';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../utils/AppError.js';
import { getTripForMember, hasRole } from '../services/tripService.js';

const assertRole = (role, minimum) => {
  if (!hasRole(role, minimum)) throw new AppError(`Only ${minimum}s can do this`, 403);
};

// For routes shaped /trips/:id/...  Sets req.trip and req.role
export const requireRole = (minimum) =>
  asyncHandler(async (req, _res, next) => {
    const { trip, role } = await getTripForMember(req.params.id, req.user.id);
    assertRole(role, minimum);
    req.trip = trip;
    req.role = role;
    next();
  });

// For routes shaped /destinations/:id or /activities/:id. Sets req.resource, req.trip, req.role
export const requireResourceRole = (Model, minimum) =>
  asyncHandler(async (req, _res, next) => {
    const notFound = new AppError('Not found', 404);
    if (!mongoose.isValidObjectId(req.params.id)) throw notFound;
    const resource = await Model.findById(req.params.id);
    if (!resource) throw notFound;

    const { trip, role } = await getTripForMember(resource.tripId, req.user.id);
    assertRole(role, minimum);
    Object.assign(req, { resource, trip, role });
    next();
  });
