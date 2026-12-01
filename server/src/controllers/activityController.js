import { asyncHandler } from '../utils/asyncHandler.js';
import * as itineraryService from '../services/itineraryService.js';
import { recordChange } from '../services/collabService.js';
import { EVENTS } from '../sockets/events.js';
import { activityView } from '../views/itineraryView.js';

const notify = (req, action) =>
  recordChange({
    tripId: req.trip._id,
    user: req.user,
    event: EVENTS.ITINERARY,
    entity: 'activity',
    action,
  });

export const create = asyncHandler(async (req, res) => {
  const activity = await itineraryService.addActivity(req.trip, req.body);
  await notify(req, 'created');
  res.status(201).json(activityView(activity));
});

export const update = asyncHandler(async (req, res) => {
  const activity = await itineraryService.updateActivity(req.resource, req.trip, req.body);
  await notify(req, 'updated');
  res.json(activityView(activity));
});

export const remove = asyncHandler(async (req, res) => {
  await itineraryService.removeActivity(req.resource);
  await notify(req, 'deleted');
  res.status(204).end();
});

export const reorder = asyncHandler(async (req, res) => {
  await itineraryService.reorderActivities(req.trip._id, req.body.ids);
  await notify(req, 'reordered');
  res.status(204).end();
});
