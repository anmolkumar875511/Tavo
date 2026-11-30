import { asyncHandler } from '../utils/asyncHandler.js';
import * as itineraryService from '../services/itineraryService.js';
import { destinationView } from '../views/itineraryView.js';

export const create = asyncHandler(async (req, res) => {
  const destination = await itineraryService.addDestination(req.trip, req.body);
  res.status(201).json(destinationView(destination));
});

export const update = asyncHandler(async (req, res) => {
  const destination = await itineraryService.updateDestination(req.resource, req.trip, req.body);
  res.json(destinationView(destination));
});

export const remove = asyncHandler(async (req, res) => {
  await itineraryService.removeDestination(req.resource);
  res.status(204).end();
});

export const reorder = asyncHandler(async (req, res) => {
  await itineraryService.reorderDestinations(req.trip._id, req.body.ids);
  res.status(204).end();
});
