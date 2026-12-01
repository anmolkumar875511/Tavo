import { z } from 'zod';

export const MAX_RESULTS = 6;
export const DEFAULT_VISIT_HOURS = 1.5;

const normalize = (name) => name.trim().toLowerCase();

// ---------- places from OpenTripMap ----------
export const parsePlaces = (rows) => {
  const seen = new Set();
  return rows
    .filter((row) => row?.name?.trim())
    .map((row) => ({
      name: row.name.trim(),
      rate: Number.parseInt(String(row.rate), 10) || 0,
      distanceM: Math.round(row.dist ?? 0),
      kinds: String(row.kinds ?? '').split(',').filter(Boolean).slice(0, 3),
    }))
    .filter((place) => !seen.has(normalize(place.name)) && seen.add(normalize(place.name)))
    .sort((a, b) => b.rate - a.rate || a.distanceM - b.distanceM)
    .slice(0, 15);
};

// ---------- LLM output ----------
const itemSchema = z.object({
  name: z.string().trim().min(1),
  why: z.string().trim().min(1).max(200),
  durationHrs: z.coerce.number().positive().max(12),
  estCost: z.coerce.number().min(0),
  bestTime: z.string().trim().max(60).optional().default(''),
});
const responseSchema = z.object({ recommendations: z.array(itemSchema).min(1).max(12) });

// Returns the validated list, or null when the text is not what we asked for
export const parseLlmJson = (text) => {
  try {
    const cleaned = text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
    const result = responseSchema.safeParse(JSON.parse(cleaned));
    return result.success ? result.data.recommendations : null;
  } catch {
    return null;
  }
};

// The LLM may only pick from the real places we gave it
export const groundInPlaces = (items, places) => {
  const known = new Set(places.map((p) => normalize(p.name)));
  return items.filter((item) => known.has(normalize(item.name)));
};

// Time and money are checked in code, never trusted to the LLM
export const filterByConstraints = (items, { freeHours, remainingBudget }) =>
  items.filter(
    (item) =>
      item.durationHrs <= freeHours && (remainingBudget === null || item.estCost <= remainingBudget),
  );

export const fallbackFromPlaces = (places, { freeHours }) =>
  places
    .map((place) => ({
      name: place.name,
      why: place.kinds[0] ? `Popular nearby · ${place.kinds[0].replace(/_/g, ' ')}` : 'Popular nearby',
      durationHrs: DEFAULT_VISIT_HOURS,
      estCost: 0,
      bestTime: '',
    }))
    .filter((item) => item.durationHrs <= freeHours)
    .slice(0, MAX_RESULTS);

// ---------- cache key ----------
export const budgetBand = (remaining) => {
  if (remaining === null) return 'any';
  if (remaining <= 0) return 'none';
  if (remaining < 500) return 'low';
  if (remaining < 2000) return 'mid';
  return remaining < 5000 ? 'high' : 'max';
};

export const durationBand = (hours) => {
  if (hours <= 1) return 'h1';
  if (hours <= 2) return 'h2';
  if (hours <= 4) return 'h4';
  return hours <= 8 ? 'h8' : 'h8plus';
};

export const cacheKey = ({ lat, lng, freeHours, remainingBudget }) =>
  `${lat.toFixed(2)},${lng.toFixed(2)}|${budgetBand(remainingBudget)}|${durationBand(freeHours)}`;
