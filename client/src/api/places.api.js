import { http } from './http.js';

export const searchPlacesRequest = (q) =>
  http.get('/places/search', { params: { q } }).then((res) => res.data.results);
