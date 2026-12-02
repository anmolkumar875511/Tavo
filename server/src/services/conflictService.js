import { detectConflicts } from '../utils/conflictRules.js';
import { activityView, destinationView } from '../views/itineraryView.js';
import { getItinerary } from './itineraryService.js';

export const getConflicts = async (tripId) => {
  // Proposals are not part of the plan yet, so they cannot clash with it
  const { destinations, activities } = await getItinerary(tripId, {
    confirmedOnly: true,
  });
  const conflicts = detectConflicts({
    destinations: destinations.map(destinationView),
    activities: activities.map((a) => activityView(a)),
  });
  return {
    conflicts,
    errorCount: conflicts.filter((c) => c.severity === 'error').length,
    warningCount: conflicts.filter((c) => c.severity === 'warning').length,
  };
};
