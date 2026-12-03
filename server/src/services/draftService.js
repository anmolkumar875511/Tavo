import { ACTIVITY_STATUS } from '../config/constants.js';
import { AppError } from '../utils/AppError.js';
import { DAY_MS, startOfUtcDay } from '../utils/dates.js';
import { routeMessages, stopMessages } from '../utils/draftPrompts.js';
import {
  allocateStops,
  cleanDayActivities,
  draftErrors,
  draftTotals,
  parseDayPlan,
  parseRoute,
  stopDayWindows,
  toIso,
} from '../utils/draftRules.js';
import { haversineKm } from '../utils/geo.js';
import { logger } from '../utils/logger.js';
import { searchPlaces } from './geocodeService.js';
import { addActivity, addDestination } from './itineraryService.js';
import { chat, isLlmConfigured } from './llm/llmClient.js';
import { fetchNearbyPlaces, isPlacesConfigured } from './places/openTripMapClient.js';

const SAME_PLACE_KM = 15; // a suggested stop this close to an existing one is a repeat
const day = (value) => new Date(value).toISOString().slice(0, 10);

// The outside world, in one place, so tests can swap it for fakes
const defaultDeps = {
  isConfigured: isLlmConfigured,
  chat,
  geocode: searchPlaces,
  nearbyPlaces: async (stop) => (isPlacesConfigured() ? fetchNearbyPlaces(stop) : []),
};

// An LLM that times out or breaks should read as "try again", not as a crash
const ask = async (deps, args) => {
  try {
    return await deps.chat({ json: true, ...args });
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError('The AI service did not respond. Try again in a moment', 502);
  }
};

// First search result for each suggested place. Places we cannot find are dropped,
// because a stop without real coordinates cannot go on the map
const locateStops = async (route, existing, deps) => {
  const found = [];
  let failed = 0;
  for (const stop of route) {
    try {
      const [place] = await deps.geocode(stop.place);
      if (!place) continue;
      const tooClose = (other) => haversineKm(place, other) < SAME_PLACE_KM;
      if (existing.some(tooClose) || found.some(tooClose)) continue;
      found.push({
        ...stop,
        name: place.name,
        label: place.label,
        lat: place.lat,
        lng: place.lng,
      });
    } catch (error) {
      failed += 1;
      logger.warn(`Could not locate ${stop.place}`, error.message);
    }
  }
  // Every lookup failed: the place service is down or blocking us, not the request that is bad
  if (found.length === 0 && failed === route.length) {
    throw new AppError('Place search is unavailable right now. Try again shortly', 502);
  }
  return found;
};

const planStop = async ({ stop, windows, request, trip, budgetShare, deps }) => {
  const nearby = await deps.nearbyPlaces(stop).catch(() => []);
  const places = nearby.length ? nearby : null;
  const text = await ask(deps, {
    maxTokens: 1500,
    messages: stopMessages({
      request,
      stopName: stop.label ?? stop.name,
      windows,
      places: places ?? [],
      budget: budgetShare,
      currency: trip.currency,
    }),
  });

  const plan = parseDayPlan(text);
  const names = places?.map((p) => p.name) ?? null;
  return windows.flatMap((window) =>
    cleanDayActivities({ raw: plan.get(window.date) ?? [], window, places: names }).map(
      (a) => ({
        title: a.title,
        category: a.category,
        start: toIso(window.date, a.startMin),
        end: toIso(window.date, a.endMin),
        cost: a.cost,
        notes: a.notes,
        verified: a.verified,
      }),
    ),
  );
};

// Builds a draft. Saves nothing: the person reviews it first.
// destinations are the stops already in the trip, in order. The draft fills the days after them
export const generateDraft = async (
  { trip, destinations, prompt },
  deps = defaultDeps,
) => {
  if (!deps.isConfigured()) {
    throw new AppError(
      'AI drafts are not set up on this server (the LLM key is missing)',
      503,
    );
  }

  const last = destinations.at(-1);
  const from = startOfUtcDay(last ? last.departureDate : trip.startDate);
  const to = startOfUtcDay(trip.endDate);
  const nights = Math.round((to - from) / DAY_MS);
  if (last && nights <= 0) {
    throw new AppError(
      'There are no free days left in this trip. Extend the trip dates first',
      409,
    );
  }

  const route = parseRoute(
    await ask(deps, {
      maxTokens: 500,
      messages: routeMessages({
        request: prompt,
        startDate: day(from),
        endDate: day(to),
        nights,
        existingStops: destinations.map((d) => d.name),
        budget: trip.budget,
        currency: trip.currency,
      }),
    }),
  );
  if (route.length === 0) {
    throw new AppError(
      'The AI could not plan a route from that. Try describing the trip differently',
      422,
    );
  }

  const located = await locateStops(route, destinations, deps);
  if (located.length === 0) {
    throw new AppError(
      'We could not find the suggested places on the map. Try a more specific request',
      422,
    );
  }
  const stops = allocateStops({ stops: located, from, to });

  const totalDays = Math.max(1, nights);
  const warnings = [];
  const planned = await Promise.all(
    stops.map(async (stop, index) => {
      const windows = stopDayWindows({
        arrivalDate: stop.arrivalDate,
        departureDate: stop.departureDate,
        isLastStop: index === stops.length - 1,
        followsStay: index > 0 || Boolean(last),
      });
      const budgetShare =
        trip.budget > 0
          ? Math.round((trip.budget * Math.max(1, stop.nights)) / totalDays)
          : 0;
      try {
        return await planStop({
          stop,
          windows,
          request: prompt,
          trip,
          budgetShare,
          deps,
        });
      } catch (error) {
        logger.warn(`Could not plan activities for ${stop.name}`, error.message);
        warnings.push(
          `Activities for ${stop.name} could not be planned. You can add them by hand`,
        );
        return [];
      }
    }),
  );

  const draftStops = stops.map((stop, i) => ({
    key: `s${i + 1}`,
    name: stop.name,
    label: stop.label,
    lat: stop.lat,
    lng: stop.lng,
    arrivalDate: stop.arrivalDate.toISOString(),
    departureDate: stop.departureDate.toISOString(),
    activities: planned[i].map((a, j) => ({ key: `s${i + 1}-a${j + 1}`, ...a })),
  }));

  const totals = draftTotals(draftStops);
  if (draftStops.some((s) => s.activities.some((a) => a.verified === false))) {
    warnings.push(
      'Place names could not be checked against a places database. Please verify them',
    );
  }
  if (trip.budget > 0 && totals.cost > trip.budget) {
    warnings.push(
      `The estimated cost (${totals.cost} ${trip.currency}) is over your budget (${trip.budget} ${trip.currency})`,
    );
  }
  for (const stop of draftStops) {
    if (stop.activities.length === 0 && !warnings.some((w) => w.includes(stop.name))) {
      warnings.push(`No activities were suggested for ${stop.name}`);
    }
  }

  return {
    prompt,
    currency: trip.currency,
    budget: trip.budget,
    stops: draftStops,
    totals,
    warnings,
  };
};

// Saves a reviewed draft. It is checked completely before the first write, so a bad draft saves nothing.
// Activities become proposals (the group votes) or go straight into the plan
export const applyDraft = async ({ trip, user, stops, mode }) => {
  const errors = draftErrors(stops, trip);
  if (Object.keys(errors).length) {
    throw new AppError('Please check the highlighted fields', 400, errors);
  }

  const status =
    mode === 'proposals' ? ACTIVITY_STATUS.PROPOSED : ACTIVITY_STATUS.CONFIRMED;
  const created = [];
  let activityCount = 0;

  for (const stop of stops) {
    const destination = await addDestination(trip, {
      name: stop.name,
      lat: stop.lat,
      lng: stop.lng,
      arrivalDate: stop.arrivalDate,
      departureDate: stop.departureDate,
    });
    created.push({ id: destination.id, name: stop.name });

    for (const activity of stop.activities) {
      await addActivity(
        trip,
        { ...activity, destinationId: destination._id, status },
        user.id,
      );
      activityCount += 1;
    }
  }
  return { destinations: created, activityCount, mode };
};
