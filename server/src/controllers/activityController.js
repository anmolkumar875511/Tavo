import { asyncHandler } from '../utils/asyncHandler.js';
import * as itineraryService from '../services/itineraryService.js';
import { activityView } from '../views/itineraryView.js';

export const create = asyncHandler(async (req, res) => {
  const activity = await itineraryService.addActivity(req.trip, req.body);
  res.status(201).json(activityView(activity));
});

export const update = asyncHandler(async (req, res) => {
  const activity = await itineraryService.updateActivity(req.resource, req.trip, req.body);
  res.json(activityView(activity));
});

export const remove = asyncHandler(async (req, res) => {
  await itineraryService.removeActivity(req.resource);
  res.status(204).end();
});

export const reorder = asyncHandler(async (req, res) => {
  await itineraryService.reorderActivities(req.trip._id, req.body.ids);
  res.status(204).end();
});
