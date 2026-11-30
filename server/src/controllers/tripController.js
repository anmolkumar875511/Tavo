import { asyncHandler } from '../utils/asyncHandler.js';
import * as tripService from '../services/tripService.js';
import { tripView } from '../views/tripView.js';

export const create = asyncHandler(async (req, res) => {
  const trip = await tripService.createTrip(req.user.id, req.body);
  res.status(201).json(tripView(trip, req.user.id));
});

export const list = asyncHandler(async (req, res) => {
  const trips = await tripService.listTrips(req.user.id);
  res.json(trips.map((trip) => tripView(trip, req.user.id)));
});

export const getOne = asyncHandler(async (req, res) => {
  res.json(tripView(req.trip, req.user.id));
});

export const update = asyncHandler(async (req, res) => {
  const trip = await tripService.updateTrip(req.trip, req.body);
  res.json(tripView(trip, req.user.id));
});

export const remove = asyncHandler(async (req, res) => {
  await tripService.deleteTrip(req.trip);
  res.status(204).end();
});

export const join = asyncHandler(async (req, res) => {
  const trip = await tripService.joinTrip(req.user.id, req.body.inviteCode);
  res.json(tripView(trip, req.user.id));
});
