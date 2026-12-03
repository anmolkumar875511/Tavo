import { useQuery } from '@tanstack/react-query';
import { fetchWeather } from '../api/weather.api.js';
import { indexWeather, weatherSignature } from '../utils/weather.js';
import { tripKeys } from './useTrip.js';

// Weather is a bonus: no retries, and no error toast. If it fails, the plan just shows no forecast.
// The server caches forecasts for hours, so a long staleTime here is fine.
export const useWeather = (tripId, destinations) =>
  useQuery({
    queryKey: [...tripKeys.weather(tripId), weatherSignature(destinations)],
    queryFn: () => fetchWeather(tripId),
    select: indexWeather,
    enabled: destinations.length > 0,
    staleTime: 30 * 60 * 1000,
    retry: false,
  });
