import { env } from '../../config/env.js';
import { parsePlaces } from '../../utils/recommendRules.js';

export const isPlacesConfigured = () => Boolean(env.openTripMapKey);

export const fetchNearbyPlaces = async ({ lat, lng }) => {
  const url = new URL('/0.1/en/places/radius', 'https://api.opentripmap.com');
  url.search = new URLSearchParams({
    radius: '12000',
    lon: String(lng),
    lat: String(lat),
    kinds: 'interesting_places',
    rate: '2',
    format: 'json',
    limit: '40',
    apikey: env.openTripMapKey,
  }).toString();

  const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`OpenTripMap ${res.status}`);
  return parsePlaces(await res.json());
};
