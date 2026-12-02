import { addDays, startOfUtcDay } from './dates.js';

// Pure weather rules. No network, no database.
// Itinerary times are wall-clock times at the destination (stored as UTC, shown as UTC),
// and Open-Meteo hours are local time at the destination, so the two line up directly.

export const FORECAST_DAYS = 16; // the most Open-Meteo gives for free
export const OUTDOOR_CATEGORIES = Object.freeze(['sightseeing', 'leisure']);

const RAIN_CHANCE_LIMIT = 60; // percent, in any hour of the activity
const RAIN_MM_LIMIT = 2; // millimetres over the whole activity
const HEAT_LIMIT_C = 40;
const EARLIEST_HOUR = 7;
const LATEST_END_HOUR = 21;
const HOUR_MS = 3_600_000;

const dayOf = (value) => new Date(value).toISOString().slice(0, 10);
const round = (value) => (value === null ? null : Math.round(value));
const num = (value) => (Number.isFinite(value) ? value : null);
const two = (hour) => String(hour).padStart(2, '0');

// WMO weather codes, grouped into the few kinds the screen needs
export const describeWeatherCode = (code) => {
  if (code === 0) return { kind: 'clear', label: 'Clear' };
  if (code === 1) return { kind: 'clear', label: 'Mostly clear' };
  if (code === 2) return { kind: 'cloudy', label: 'Partly cloudy' };
  if (code === 3) return { kind: 'cloudy', label: 'Overcast' };
  if (code === 45 || code === 48) return { kind: 'fog', label: 'Fog' };
  if (code >= 51 && code <= 57) return { kind: 'rain', label: 'Drizzle' };
  if (code >= 61 && code <= 67) return { kind: 'rain', label: 'Rain' };
  if (code >= 71 && code <= 77) return { kind: 'snow', label: 'Snow' };
  if (code >= 80 && code <= 82) return { kind: 'rain', label: 'Showers' };
  if (code === 85 || code === 86) return { kind: 'snow', label: 'Snow showers' };
  if (code >= 95 && code <= 99) return { kind: 'storm', label: 'Thunderstorm' };
  return { kind: 'cloudy', label: 'Cloudy' };
};

// Turns the Open-Meteo answer into one object per day, with its 24 hours inside.
// Anything unexpected gives an empty list, never an error
export const parseForecast = (json) => {
  const { daily, hourly } = json ?? {};
  if (!Array.isArray(daily?.time)) return [];

  const hoursByDate = new Map();
  (hourly?.time ?? []).forEach((stamp, i) => {
    const date = stamp.slice(0, 10);
    const hour = {
      hour: Number(stamp.slice(11, 13)),
      temp: num(hourly.temperature_2m?.[i]),
      rainChance: num(hourly.precipitation_probability?.[i]),
      rainMm: num(hourly.precipitation?.[i]),
      code: num(hourly.weather_code?.[i]),
    };
    hoursByDate.set(date, [...(hoursByDate.get(date) ?? []), hour]);
  });

  return daily.time.map((date, i) => ({
    date,
    code: num(daily.weather_code?.[i]),
    tempMax: round(num(daily.temperature_2m_max?.[i])),
    tempMin: round(num(daily.temperature_2m_min?.[i])),
    rainChance: num(daily.precipitation_probability_max?.[i]),
    hours: hoursByDate.get(date) ?? [],
  }));
};

// What the screen shows for a day: no hourly detail
export const summarizeDay = ({ date, code, tempMax, tempMin, rainChance }) => ({
  date,
  ...describeWeatherCode(code),
  tempMax,
  tempMin,
  rainChance,
});

// Only ask for places whose stay touches the days a forecast can cover
export const inForecastWindow = ({ arrivalDate, departureDate }, now = new Date()) => {
  const today = startOfUtcDay(now);
  return (
    new Date(arrivalDate) <= addDays(today, FORECAST_DAYS) &&
    new Date(departureDate) >= addDays(today, -1)
  );
};

// The forecast hours that fall inside an activity (at least the hour it starts in)
export const windowHours = (day, activity) => {
  const dayStart = Date.parse(`${day.date}T00:00:00Z`);
  const startMs = new Date(activity.start).getTime();
  const endMs = activity.end ? new Date(activity.end).getTime() : startMs + HOUR_MS;
  const first = Math.floor((startMs - dayStart) / HOUR_MS);
  const last = Math.min(24, Math.max(Math.ceil((endMs - dayStart) / HOUR_MS), first + 1));
  return day.hours.filter((h) => h.hour >= first && h.hour < last);
};

// The worst problem in these hours, or null. Storms beat snow, snow beats rain, rain beats heat
export const weatherIssue = (hours) => {
  if (hours.length === 0) return null;
  if (hours.some((h) => h.code >= 95)) return { kind: 'storm' };
  if (hours.some((h) => describeWeatherCode(h.code).kind === 'snow'))
    return { kind: 'snow' };

  const chance = Math.max(...hours.map((h) => h.rainChance ?? 0));
  const mm = hours.reduce((sum, h) => sum + (h.rainMm ?? 0), 0);
  if (chance >= RAIN_CHANCE_LIMIT || mm >= RAIN_MM_LIMIT) {
    return { kind: 'rain', chance, mm: Math.round(mm * 10) / 10 };
  }

  const temp = Math.max(...hours.map((h) => h.temp ?? -Infinity));
  if (temp >= HEAT_LIMIT_C) return { kind: 'heat', temp: Math.round(temp) };
  return null;
};

// The start hour closest to the planned one where the same activity has no weather problem.
// When an earlier and a later hour are equally close, the later one wins (waiting out the rain
// is easier than starting at 7). It ignores other activities, so the message only says "around"
export const findBetterStart = (day, activity) => {
  const startMs = new Date(activity.start).getTime();
  const endMs = activity.end ? new Date(activity.end).getTime() : startMs + HOUR_MS;
  const length = Math.max(1, Math.ceil((endMs - startMs) / HOUR_MS));
  const plannedHour = new Date(activity.start).getUTCHours();

  let best = null;
  for (let hour = EARLIEST_HOUR; hour + length <= LATEST_END_HOUR; hour += 1) {
    const hours = day.hours.filter((h) => h.hour >= hour && h.hour < hour + length);
    if (hour === plannedHour || hours.length < length || weatherIssue(hours)) continue;
    if (best === null || Math.abs(hour - plannedHour) <= Math.abs(best - plannedHour))
      best = hour;
  }
  return best;
};

const describeIssue = (issue, title) => {
  if (issue.kind === 'storm') return `Thunderstorms are forecast during “${title}”`;
  if (issue.kind === 'snow') return `Snow is forecast during “${title}”`;
  if (issue.kind === 'heat')
    return `It will be very hot (${issue.temp}°C) during “${title}”`;
  return issue.chance >= RAIN_CHANCE_LIMIT
    ? `Rain is likely (${issue.chance}%) during “${title}”`
    : `Rain is forecast (${issue.mm} mm) during “${title}”`;
};

// A warning for each outdoor activity that meets bad weather.
// forecasts maps a destination id to its list of forecast days
export const weatherConflicts = ({ activities, forecasts }) => {
  const conflicts = [];
  for (const activity of activities) {
    if (!OUTDOOR_CATEGORIES.includes(activity.category)) continue;
    const date = dayOf(activity.start);
    const day = forecasts.get(activity.destinationId)?.find((d) => d.date === date);
    if (!day) continue;

    const issue = weatherIssue(windowHours(day, activity));
    if (!issue) continue;

    const better = findBetterStart(day, activity);
    conflicts.push({
      id: `weather:${activity.id}`,
      type: 'weather',
      severity: 'warning',
      day: date,
      activityIds: [activity.id],
      message: `${describeIssue(issue, activity.title)}${
        better === null ? '' : `. A better time is around ${two(better)}:00`
      }`,
    });
  }
  return conflicts;
};
