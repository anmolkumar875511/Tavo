import { asyncHandler } from '../utils/asyncHandler.js';
import { getConflicts } from '../services/conflictService.js';
import { getItinerary } from '../services/itineraryService.js';
import { previewOptimization } from '../services/optimizeService.js';
import { recommendForDay } from '../services/recommendService.js';
import { getWeatherView } from '../services/weatherService.js';
import { destinationView } from '../views/itineraryView.js';

export const optimize = asyncHandler(async (req, res) => {
  const { destinations } = await getItinerary(req.trip._id);
  res.json(await previewOptimization(destinations.map(destinationView), req.body.mode));
});

export const conflicts = asyncHandler(async (req, res) => {
  res.json(await getConflicts(req.trip._id));
});

export const weather = asyncHandler(async (req, res) => {
  const { destinations } = await getItinerary(req.trip._id);
  res.json(await getWeatherView(destinations.map(destinationView)));
});

export const recommendations = asyncHandler(async (req, res) => {
  const { destinationId, day } = req.query;
  res.json(await recommendForDay({ trip: req.trip, destinationId, day }));
});
