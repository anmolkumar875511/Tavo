import { http } from './http.js';

export const fetchWeather = (tripId) =>
  http.get(`/trips/${tripId}/weather`).then((res) => res.data);
