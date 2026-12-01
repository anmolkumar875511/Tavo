import { estimateMinutes, haversineKm } from './geo.js';

export const MAX_DAY_HOURS = 14;
export const DEFAULT_DURATION_MIN = 60;
const MINUTE_MS = 60_000;
const MIN_TRAVEL_MIN = 5; // ignore "travel" between near-identical coordinates

const dayOf = (value) => new Date(value).toISOString().slice(0, 10);
const startMs = (a) => new Date(a.start).getTime();
const endMs = (a) => (a.end ? new Date(a.end).getTime() : startMs(a) + DEFAULT_DURATION_MIN * MINUTE_MS);

export const plannedHours = (activities) =>
  activities.reduce((total, a) => total + (endMs(a) - startMs(a)) / 3_600_000, 0);

const duration = (minutes) => {
  const rounded = Math.round(minutes);
  const h = Math.floor(rounded / 60);
  const m = rounded % 60;
  return h ? `${h}h${m ? ` ${m}m` : ''}` : `${m}m`;
};

// Runs per day, on activities sorted by start time
export const detectConflicts = ({ activities, destinations }) => {
  const places = new Map(destinations.map((d) => [d.id, d]));
  const days = new Map();
  for (const activity of activities) {
    const key = dayOf(activity.start);
    days.set(key, [...(days.get(key) ?? []), activity]);
  }

  const conflicts = [];
  for (const [day, list] of [...days].sort(([a], [b]) => a.localeCompare(b))) {
    const sorted = [...list].sort((a, b) => startMs(a) - startMs(b) || endMs(a) - endMs(b));

    for (let i = 0; i < sorted.length - 1; i += 1) {
      const [a, b] = [sorted[i], sorted[i + 1]];
      const gapMin = (startMs(b) - endMs(a)) / MINUTE_MS;

      if (a.end && startMs(b) < endMs(a)) {
        conflicts.push({
          id: `overlap:${a.id}+${b.id}`,
          type: 'overlap',
          severity: 'error',
          day,
          activityIds: [a.id, b.id],
          message: `“${a.title}” overlaps with “${b.title}”`,
        });
        continue;
      }

      const from = places.get(a.destinationId);
      const to = places.get(b.destinationId);
      if (from && to && from.id !== to.id) {
        const travelMin = estimateMinutes(haversineKm(from, to));
        if (travelMin >= MIN_TRAVEL_MIN && gapMin < travelMin) {
          conflicts.push({
            id: `travel:${a.id}+${b.id}`,
            type: 'travel',
            severity: 'warning',
            day,
            activityIds: [a.id, b.id],
            message: `${from.name} to ${to.name} takes about ${duration(travelMin)}, but only ${duration(Math.max(gapMin, 0))} is free before “${b.title}”`,
          });
        }
      }
    }

    const hours = plannedHours(sorted);
    if (hours > MAX_DAY_HOURS) {
      conflicts.push({
        id: `overload:${day}`,
        type: 'overload',
        severity: 'warning',
        day,
        activityIds: sorted.map((a) => a.id),
        message: `${Math.round(hours * 10) / 10} hours planned, over the ${MAX_DAY_HOURS}-hour limit`,
      });
    }
  }
  return conflicts;
};
