import { asyncHandler } from '../utils/asyncHandler.js';
import * as tripService from '../services/tripService.js';
import { announceTripDeleted, recordChange } from '../services/collabService.js';
import { EVENTS } from '../sockets/events.js';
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
  await tripService.updateTrip(req.trip, req.body);
  await recordChange({
    tripId: req.trip._id,
    user: req.user,
    event: EVENTS.TRIP,
    entity: 'trip',
    action: 'updated',
  });
  res.json(tripView(await tripService.getTripById(req.trip.id), req.user.id));
});

export const remove = asyncHandler(async (req, res) => {
  await tripService.deleteTrip(req.trip);
  announceTripDeleted({ tripId: req.trip._id, user: req.user });
  res.status(204).end();
});

export const join = asyncHandler(async (req, res) => {
  const { trip, joined } = await tripService.joinTrip(req.user.id, req.body.inviteCode);
  if (joined) {
    await recordChange({
      tripId: trip._id,
      user: req.user,
      event: EVENTS.MEMBER_JOINED,
      entity: 'member',
      action: 'joined',
    });
  }
  res.json(tripView(await tripService.getTripById(trip.id), req.user.id));
});
