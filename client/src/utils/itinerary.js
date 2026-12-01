// All itinerary times are "floating": stored as UTC and shown as UTC, so they never shift by timezone
const DAY_MS = 86_400_000;
const dayFormat = new Intl.DateTimeFormat('en-IN', {
  timeZone: 'UTC',
  weekday: 'short',
  day: 'numeric',
  month: 'short',
});
const timeFormat = new Intl.DateTimeFormat('en-IN', {
  timeZone: 'UTC',
  hour: 'numeric',
  minute: '2-digit',
  hour12: true,
});

export const dayKey = (value) => new Date(value).toISOString().slice(0, 10);
export const timeInput = (value) => new Date(value).toISOString().slice(11, 16);
export const toUtcIso = (day, time) => `${day}T${time}:00.000Z`;

export const formatDay = (key) => dayFormat.format(new Date(`${key}T00:00:00Z`));
export const formatTime = (value) => timeFormat.format(new Date(value)).toUpperCase();
export const formatActivityTime = ({ start, end }) =>
  end ? `${formatTime(start)} – ${formatTime(end)}` : formatTime(start);

export const dayNumber = (key, tripStart) =>
  Math.round((Date.parse(key) - Date.parse(dayKey(tripStart))) / DAY_MS) + 1;

export const daysBetween = (from, to) => {
  const days = [];
  for (let t = Date.parse(dayKey(from)); t <= Date.parse(dayKey(to)); t += DAY_MS) {
    days.push(new Date(t).toISOString().slice(0, 10));
  }
  return days;
};

export const byOrder = (a, b) => a.order - b.order;

// Days of a stay, plus any day that already has activities outside the stay dates
export const buildDays = (destination, activities) => {
  const mine = activities.filter((a) => a.destinationId === destination.id);
  const keys = new Set([
    ...daysBetween(destination.arrivalDate, destination.departureDate),
    ...mine.map((a) => dayKey(a.start)),
  ]);
  return [...keys].sort().map((date) => ({
    date,
    activities: mine.filter((a) => dayKey(a.start) === date).sort(byOrder),
  }));
};

// First free half-hour after the day's last activity (never before 9:00)
export const nextSlot = (day, dayActivities, durationHrs) => {
  const HOUR = 3_600_000;
  const HALF_HOUR = 1_800_000;
  const lastEnd = dayActivities.reduce(
    (latest, a) => Math.max(latest, Date.parse(a.end ?? a.start) + (a.end ? 0 : HOUR)),
    Date.parse(`${day}T09:00:00Z`),
  );
  const start = Math.ceil(lastEnd / HALF_HOUR) * HALF_HOUR;
  return {
    start: new Date(start).toISOString(),
    end: new Date(start + durationHrs * HOUR).toISOString(),
  };
};
