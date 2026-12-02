import { detectConflicts } from '../utils/conflictRules.js';
import { weatherConflicts } from '../utils/weatherRules.js';
import { activityView, destinationView } from '../views/itineraryView.js';
import { getItinerary } from './itineraryService.js';
import { getForecasts } from './weatherService.js';

const byDay = (a, b) => a.day.localeCompare(b.day); // stable, so each day keeps its order

// loadForecasts can be swapped in tests
export const getConflicts = async (tripId, { loadForecasts = getForecasts } = {}) => {
  // Proposals are not part of the plan yet, so they cannot clash with it
  const { destinations, activities } = await getItinerary(tripId, {
    confirmedOnly: true,
  });
  const destinationViews = destinations.map(destinationView);
  const activityViews = activities.map((a) => activityView(a));

  const conflicts = [
    ...detectConflicts({ destinations: destinationViews, activities: activityViews }),
    ...weatherConflicts({
      activities: activityViews,
      forecasts: await loadForecasts(destinationViews),
    }),
  ].sort(byDay);

  return {
    conflicts,
    errorCount: conflicts.filter((c) => c.severity === 'error').length,
    warningCount: conflicts.filter((c) => c.severity === 'warning').length,
  };
};
