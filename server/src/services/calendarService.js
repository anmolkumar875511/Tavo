import { buildCalendar } from '../utils/icsRules.js';
import { getItinerary } from './itineraryService.js';
import { activityView, destinationView } from '../views/itineraryView.js';

// For trip members: notes and planned costs are included
export const buildTripCalendar = async (trip) => {
  const { destinations, activities } = await getItinerary(trip._id, {
    confirmedOnly: true,
  });
  return buildCalendar({
    title: trip.title,
    currency: trip.currency,
    destinations: destinations.map(destinationView),
    activities: activities.map((a) => activityView(a)),
    detail: 'full',
  });
};

// For share links: takes the data the share service already loaded, and hides notes and costs
export const buildSharedCalendar = ({ trip, destinations, activities }) =>
  buildCalendar({
    title: trip.title,
    destinations: destinations.map(destinationView),
    activities: activities.map((a) => activityView(a)),
    detail: 'public',
  });
