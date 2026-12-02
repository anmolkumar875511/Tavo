import { asyncHandler } from '../utils/asyncHandler.js';
import * as itineraryService from '../services/itineraryService.js';
import { eligibleVoters } from '../utils/voteRules.js';
import { itineraryView } from '../views/itineraryView.js';

export const get = asyncHandler(async (req, res) => {
  const itinerary = await itineraryService.getItinerary(req.trip._id);
  res.json(
    itineraryView(itinerary, {
      eligible: eligibleVoters(req.trip.members),
      role: req.role,
    }),
  );
});
