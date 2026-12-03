import { z } from 'zod';
import { ACTIVITY_CATEGORIES } from '../config/constants.js';
import { addDays, DAY_MS, isWithinRange, startOfUtcDay } from './dates.js';
import { activityErrors, stayErrors } from './itineraryRules.js';

// Pure rules for AI trip drafts. No network, no database.
// The LLM only suggests. Everything it says is checked, trimmed or dropped here.

export const MAX_STOPS = 6;
export const MAX_PER_DAY = 4;
const MAX_NIGHTS_PER_STOP = 14;
const MIN_ACTIVITY_MIN = 30;
const MAX_ACTIVITY_MIN = 480;
const MAX_COST = 10_000_000;

// Minutes after midnight. A day you arrive on starts late, because you are travelling
const FIRST_DAY_START = 10 * 60;
const ARRIVAL_START = 16 * 60;
const DAY_START = 8 * 60 + 30;
const DAY_END = 21 * 60 + 30;

// Named places must be real. Meals and the like are generic, so there is nothing to check
const NEEDS_REAL_PLACE = ['sightseeing', 'leisure'];

const normalize = (text) => text.trim().toLowerCase();
const clamp = (value, min, max) => Math.min(Math.max(value, min), max);
const two = (n) => String(n).padStart(2, '0');
export const hhmm = (minutes) => `${two(Math.floor(minutes / 60))}:${two(minutes % 60)}`;
const toMinutes = (time) => {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
};

// ---------- reading what the LLM sent ----------
// Models sometimes wrap JSON in code fences or add a sentence around it
export const parseJsonText = (text) => {
  const cleaned = String(text ?? '')
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/, '')
    .trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const from = cleaned.indexOf('{');
    const to = cleaned.lastIndexOf('}');
    if (from === -1 || to <= from) return null;
    try {
      return JSON.parse(cleaned.slice(from, to + 1));
    } catch {
      return null;
    }
  }
};

const stopSchema = z.object({
  place: z.string().trim().min(2).max(120),
  nights: z.coerce.number().int().min(0).max(MAX_NIGHTS_PER_STOP),
});

// A list of { place, nights }, or [] when the answer is not usable. Bad items are skipped
export const parseRoute = (text) => {
  const data = parseJsonText(text);
  if (!Array.isArray(data?.stops)) return [];
  const seen = new Set();
  return data.stops
    .map((item) => stopSchema.safeParse(item))
    .filter((result) => result.success)
    .map((result) => result.data)
    .filter((stop) => !seen.has(normalize(stop.place)) && seen.add(normalize(stop.place)))
    .slice(0, MAX_STOPS);
};

// ---------- dates ----------
export const dayKeys = (from, to) => {
  const keys = [];
  const last = startOfUtcDay(to).getTime();
  for (let t = startOfUtcDay(from).getTime(); t <= last; t += DAY_MS) {
    keys.push(new Date(t).toISOString().slice(0, 10));
  }
  return keys;
};

// Fits the stops into the free nights: every stop gets at least one night, extra nights are
// taken from the longest stop (or the last stop is dropped), and spare nights are shared out
// so the whole trip is planned. Each stop starts the day the last one ends, like the manual flow
export const allocateStops = ({ stops, from, to }) => {
  if (stops.length === 0) return [];
  const available = Math.max(
    0,
    Math.round((startOfUtcDay(to) - startOfUtcDay(from)) / DAY_MS),
  );
  const sum = (list) => list.reduce((total, s) => total + s.nights, 0);

  let list = stops.map((s) => ({
    ...s,
    nights: available === 0 ? 0 : Math.max(1, s.nights),
  }));
  if (available === 0) list = list.slice(0, 1);

  while (available > 0 && sum(list) > available) {
    const longest = list.reduce(
      (best, s, i) => (s.nights > list[best].nights ? i : best),
      0,
    );
    if (list[longest].nights > 1) list[longest].nights -= 1;
    else list = list.slice(0, -1);
  }
  for (
    let i = 0, total = sum(list);
    available > 0 && total < available;
    i = (i + 1) % list.length
  ) {
    list[i].nights += 1;
    total += 1;
  }

  let cursor = startOfUtcDay(from);
  return list.map((stop) => {
    const arrivalDate = cursor;
    const departureDate = addDays(cursor, stop.nights);
    cursor = departureDate;
    return { ...stop, arrivalDate, departureDate };
  });
};

// The days of a stop that can hold activities, and the time window of each.
// A day you move to another stop is a travel day: nothing is planned in the stop you leave,
// so the plan never asks for two cities in one day
export const stopDayWindows = ({
  arrivalDate,
  departureDate,
  isLastStop,
  followsStay,
}) => {
  const days = dayKeys(arrivalDate, departureDate);
  return days.flatMap((date, i) => {
    const leaving = days.length > 1 && i === days.length - 1 && !isLastStop;
    if (leaving) return [];
    const from = i === 0 ? (followsStay ? ARRIVAL_START : FIRST_DAY_START) : DAY_START;
    return [{ date, from, to: DAY_END }];
  });
};

// ---------- activities ----------
const rawActivity = z.object({
  title: z.string().trim().min(2).max(120),
  category: z.string().trim().toLowerCase().optional().default('other'),
  start: z
    .string()
    .trim()
    .regex(/^([01]?\d|2[0-3]):[0-5]\d$/),
  durationMin: z.coerce.number().positive(),
  estCost: z.coerce.number().min(0).optional().default(0),
  why: z.string().trim().max(300).optional().default(''),
});

// The LLM's answer for a stop becomes a map of date to its list of suggestions
export const parseDayPlan = (text) => {
  const data = parseJsonText(text);
  if (!Array.isArray(data?.days)) return new Map();
  return new Map(
    data.days
      .filter((day) => typeof day?.date === 'string' && Array.isArray(day.activities))
      .map((day) => [day.date, day.activities]),
  );
};

// One day of suggestions, made safe. places is a list of real place names, or null when none
// could be fetched (then named places cannot be checked, and are marked unverified).
export const cleanDayActivities = ({ raw, window, places }) => {
  const known = places ? new Set(places.map(normalize)) : null;
  const items = [];

  for (const entry of raw) {
    const parsed = rawActivity.safeParse(entry);
    if (!parsed.success) continue;
    const a = parsed.data;

    const category = ACTIVITY_CATEGORIES.includes(a.category) ? a.category : 'other';
    const needsRealPlace = NEEDS_REAL_PLACE.includes(category);
    if (needsRealPlace && known && !known.has(normalize(a.title))) continue;

    const length = clamp(Math.round(a.durationMin), MIN_ACTIVITY_MIN, MAX_ACTIVITY_MIN);
    const startMin = Math.max(toMinutes(a.start), window.from); // too early is moved later
    const endMin = startMin + length;
    if (endMin > window.to) continue;

    items.push({
      title: a.title,
      category,
      startMin,
      endMin,
      cost: Math.min(Math.round(a.estCost), MAX_COST),
      notes: a.why,
      verified: needsRealPlace ? Boolean(known) : null,
    });
  }

  items.sort((a, b) => a.startMin - b.startMin);
  const kept = [];
  for (const item of items) {
    if (kept.length && item.startMin < kept.at(-1).endMin) continue; // overlaps the one before
    kept.push(item);
  }
  return kept.slice(0, MAX_PER_DAY);
};

export const toIso = (date, minutes) => `${date}T${hhmm(minutes)}:00.000Z`;

export const draftTotals = (stops) => ({
  stops: stops.length,
  activities: stops.reduce((total, s) => total + s.activities.length, 0),
  cost: stops.reduce(
    (total, s) => total + s.activities.reduce((sum, a) => sum + a.cost, 0),
    0,
  ),
});

// ---------- checking a draft before it is saved ----------
// The client sends the draft back, so it is checked again from scratch. Keys match the
// request body, so a form can show each error next to its field
export const draftErrors = (stops, trip) => {
  const errors = {};
  stops.forEach((stop, i) => {
    for (const [field, message] of Object.entries(stayErrors(stop, trip))) {
      errors[`stops.${i}.${field}`] = message;
    }
    stop.activities.forEach((activity, j) => {
      const where = `stops.${i}.activities.${j}`;
      for (const [field, message] of Object.entries(activityErrors(activity, trip))) {
        errors[`${where}.${field}`] = message;
      }
      if (!isWithinRange(activity.start, stop.arrivalDate, stop.departureDate)) {
        errors[`${where}.start`] = 'Must fall within the stay';
      }
    });
  });
  return errors;
};
