import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';
import { parseNominatim } from '../utils/nominatim.js';

// Nominatim's policy: identify the app, max 1 request per second, cache results
const MIN_GAP_MS = 1100;
const CACHE_TTL_MS = 10 * 60 * 1000;
const CACHE_MAX = 200;

const cache = new Map();
let queue = Promise.resolve();
let lastCall = 0;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const throttled = (task) => {
  const run = queue.then(async () => {
    const wait = lastCall + MIN_GAP_MS - Date.now();
    if (wait > 0) await sleep(wait);
    lastCall = Date.now();
    return task();
  });
  queue = run.catch(() => {});
  return run;
};

const fetchRows = async (query) => {
  const url = new URL('/search', env.nominatimUrl);
  url.search = new URLSearchParams({
    q: query,
    format: 'jsonv2',
    limit: '6',
    addressdetails: '1',
  }).toString();

  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': env.nominatimUserAgent, 'Accept-Language': 'en' },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) throw new Error(`Nominatim ${res.status}`);
    return await res.json();
  } catch {
    throw new AppError('Place search is unavailable right now. Try again shortly', 502);
  }
};

export const searchPlaces = async (query) => {
  const key = query.toLowerCase();
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < CACHE_TTL_MS) return hit.places;

  const places = parseNominatim(await throttled(() => fetchRows(query)));
  if (cache.size >= CACHE_MAX) cache.delete(cache.keys().next().value);
  cache.set(key, { at: Date.now(), places });
  return places;
};
