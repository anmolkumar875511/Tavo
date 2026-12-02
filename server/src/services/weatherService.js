import { env } from '../config/env.js';
import { logger } from '../utils/logger.js';
import { inForecastWindow, summarizeDay } from '../utils/weatherRules.js';
import { fetchForecast } from './weather/openMeteoClient.js';

const CACHE_TTL_MS = 3 * 60 * 60 * 1000;
const CACHE_MAX = 200;
const cache = new Map();

export const clearWeatherCache = () => cache.clear();

const keyOf = ({ lat, lng }) => `${lat.toFixed(2)},${lng.toFixed(2)}`; // about 1 km

// The cache holds the request itself, so two calls at the same moment (the plan and the
// conflict check both load on page open) share one request. A failed request is not kept
const forecastFor = (destination) => {
  const key = keyOf(destination);
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < CACHE_TTL_MS) return hit.promise;

  if (cache.size >= CACHE_MAX) cache.delete(cache.keys().next().value);
  const promise = fetchForecast(destination);
  cache.set(key, { at: Date.now(), promise });
  promise.catch(() => cache.delete(key));
  return promise;
};

// Map of destination id to forecast days. A place that fails is left out: weather is a
// bonus, so it must never break the plan or the conflict check
export const getForecasts = async (
  destinations,
  { now = new Date(), enabled = env.weatherEnabled } = {},
) => {
  const forecasts = new Map();
  if (!enabled) return forecasts;

  const wanted = destinations.filter((d) => inForecastWindow(d, now));
  const results = await Promise.allSettled(wanted.map(forecastFor));
  results.forEach((result, i) => {
    if (result.status === 'fulfilled') forecasts.set(wanted[i].id, result.value);
    else
      logger.warn(`Weather lookup failed for ${wanted[i].name}`, result.reason?.message);
  });
  return forecasts;
};

// What the plan screen needs: a short summary per day, no hourly detail
export const getWeatherView = async (destinations, options) => {
  const enabled = options?.enabled ?? env.weatherEnabled;
  const forecasts = await getForecasts(destinations, options);
  return {
    enabled,
    days: Object.fromEntries(
      [...forecasts].map(([id, days]) => [id, days.map(summarizeDay)]),
    ),
  };
};
