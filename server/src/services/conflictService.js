import { detectConflicts } from '../utils/conflictRules.js';
import { activityView, destinationView } from '../views/itineraryView.js';
import { getItinerary } from './itineraryService.js';

export const getConflicts = async (tripId) => {
  const { destinations, activities } = await getItinerary(tripId);
  const conflicts = detectConflicts({
    destinations: destinations.map(destinationView),
    activities: activities.map(activityView),
  });
  return {
    conflicts,
    errorCount: conflicts.filter((c) => c.severity === 'error').length,
    warningCount: conflicts.filter((c) => c.severity === 'warning').length,
  };
};
