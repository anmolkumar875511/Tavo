import { asyncHandler } from '../utils/asyncHandler.js';
import * as itineraryService from '../services/itineraryService.js';
import { itineraryView } from '../views/itineraryView.js';

export const get = asyncHandler(async (req, res) => {
  res.json(itineraryView(await itineraryService.getItinerary(req.trip._id)));
});
