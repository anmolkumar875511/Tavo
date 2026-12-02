import { Trip } from '../models/Trip.js';
import { AppError } from '../utils/AppError.js';
import { generateShareToken, isShareToken } from '../utils/shareToken.js';
import { getItinerary } from './itineraryService.js';

const NOT_AVAILABLE = 'This link is not available. It may have been turned off';

// Keeps the current link unless a new one is asked for (the old link then stops working)
export const enableSharing = async (trip, { regenerate = false } = {}) => {
  if (trip.shareToken && !regenerate) return trip;
  trip.shareToken = generateShareToken();
  await trip.save();
  return trip;
};

export const disableSharing = async (trip) => {
  if (!trip.shareToken) return trip;
  trip.shareToken = undefined;
  await trip.save();
  return trip;
};

// Public lookup. A wrong, malformed or turned-off token all look the same: 404
export const getSharedTrip = async (token) => {
  if (!isShareToken(token)) throw new AppError(NOT_AVAILABLE, 404);
  const trip = await Trip.findOne({ shareToken: token }).select(
    'title startDate endDate',
  );
  if (!trip) throw new AppError(NOT_AVAILABLE, 404);
  // Open proposals are the group's business, not for people with the link
  const itinerary = await getItinerary(trip._id, { confirmedOnly: true });
  return { trip, ...itinerary };
};
