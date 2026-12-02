import { ACTIVITY_STATUS } from '../config/constants.js';
import { MAX_DAY_HOURS, plannedHours } from '../utils/conflictRules.js';
import { Activity } from '../models/Activity.js';
import { Destination } from '../models/Destination.js';
import { AppError } from '../utils/AppError.js';
import { addDays, startOfUtcDay } from '../utils/dates.js';
import { logger } from '../utils/logger.js';
import {
  cacheKey,
  fallbackFromPlaces,
  filterByConstraints,
  groundInPlaces,
  MAX_RESULTS,
  parseLlmJson,
} from '../utils/recommendRules.js';
import { getSummary } from './expenseService.js';
import { chat, isLlmConfigured } from './llm/llmClient.js';
import { fetchNearbyPlaces, isPlacesConfigured } from './places/openTripMapClient.js';

const CACHE_TTL_MS = 6 * 60 * 60 * 1000;
const CACHE_MAX = 200;
const cache = new Map();

const askLlm = async ({ destination, places, freeHours, remainingBudget, currency }) => {
  const text = await chat({
    json: true,
    maxTokens: 700,
    messages: [
      {
        role: 'system',
        content: 'You are a travel planner. Reply with JSON only, no extra text.',
      },
      {
        role: 'user',
        content: JSON.stringify({
          task: `Pick up to ${MAX_RESULTS} things to do from "places" for one day in ${destination.name}. Use only exact names from "places". Each must fit in freeHours and cost no more than remainingBudget (${currency}); remainingBudget null means no limit. Keep "why" under 15 words.`,
          freeHours,
          remainingBudget,
          places: places.map(({ name, kinds }) => ({ name, kinds })),
          outputShape: {
            recommendations: [
              {
                name: 'string',
                why: 'string',
                durationHrs: 'number',
                estCost: 'number',
                bestTime: 'string',
              },
            ],
          },
        }),
      },
    ],
  });
  return parseLlmJson(text);
};

const buildRecommendations = async ({
  destination,
  freeHours,
  remainingBudget,
  currency,
}) => {
  const places = await fetchNearbyPlaces(destination);
  const constraints = { freeHours, remainingBudget };

  const canUseLlm =
    places.length > 0 &&
    isLlmConfigured() &&
    (remainingBudget === null || remainingBudget > 0);
  if (canUseLlm) {
    try {
      const parsed = await askLlm({
        destination,
        places,
        freeHours,
        remainingBudget,
        currency,
      });
      const items =
        parsed && filterByConstraints(groundInPlaces(parsed, places), constraints);
      if (items?.length) return { items: items.slice(0, MAX_RESULTS), source: 'ai' };
    } catch (error) {
      logger.warn('LLM recommendations failed, using popular places', error.message);
    }
  }
  return { items: fallbackFromPlaces(places, constraints), source: 'popular' };
};

const remember = (key, value) => {
  if (cache.size >= CACHE_MAX) cache.delete(cache.keys().next().value);
  cache.set(key, { at: Date.now(), value });
};

export const recommendForDay = async ({ trip, destinationId, day }) => {
  const destination = await Destination.findOne({ _id: destinationId, tripId: trip._id });
  if (!destination) throw new AppError('Destination not found', 404);

  const dayStart = startOfUtcDay(`${day}T00:00:00Z`);
  const [dayActivities, summary] = await Promise.all([
    Activity.find({
      tripId: trip._id,
      start: { $gte: dayStart, $lt: addDays(dayStart, 1) },
      status: { $ne: ACTIVITY_STATUS.PROPOSED },
    }),
    getSummary(trip),
  ]);

  const freeHours = Math.max(
    0,
    Math.round((MAX_DAY_HOURS - plannedHours(dayActivities)) * 10) / 10,
  );
  const remainingBudget = trip.budget > 0 ? Math.max(0, summary.remaining) : null;
  const context = {
    freeHours,
    remainingBudget,
    currency: trip.currency,
    destination: destination.name,
  };

  if (!isPlacesConfigured())
    return { ...context, items: [], source: 'unavailable', cached: false };

  const key = cacheKey({
    lat: destination.lat,
    lng: destination.lng,
    freeHours,
    remainingBudget,
  });
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < CACHE_TTL_MS)
    return { ...context, ...hit.value, cached: true };

  try {
    const result = await buildRecommendations({
      destination,
      freeHours,
      remainingBudget,
      currency: trip.currency,
    });
    remember(key, result);
    return { ...context, ...result, cached: false };
  } catch (error) {
    logger.warn('Places lookup failed', error.message);
    return { ...context, items: [], source: 'unavailable', cached: false };
  }
};
