import { env } from '../../config/env.js';
import { FORECAST_DAYS, parseForecast } from '../../utils/weatherRules.js';

// Open-Meteo needs no key. "timezone=auto" gives times in the place's own clock,
// which is the clock the itinerary uses too
export const fetchForecast = async ({ lat, lng }) => {
  const url = new URL('/v1/forecast', env.weatherUrl);
  url.search = new URLSearchParams({
    latitude: String(lat),
    longitude: String(lng),
    daily:
      'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max',
    hourly: 'temperature_2m,precipitation_probability,precipitation,weather_code',
    timezone: 'auto',
    forecast_days: String(FORECAST_DAYS),
  }).toString();

  const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`Open-Meteo ${res.status}`);
  return parseForecast(await res.json());
};
