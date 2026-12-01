import { http } from './http.js';

const data = (res) => res.data;

export const optimizeRequest = (tripId, mode) =>
  http.post(`/trips/${tripId}/optimize`, { mode }).then(data);
export const fetchConflicts = (tripId) => http.get(`/trips/${tripId}/conflicts`).then(data);
export const fetchRecommendations = (tripId, params) =>
  http.get(`/trips/${tripId}/recommendations`, { params }).then(data);

export const fetchSettlements = (tripId) => http.get(`/trips/${tripId}/settlements`).then(data);
export const recordPaymentRequest = (tripId, payload) =>
  http.post(`/trips/${tripId}/settlements`, payload).then(data);
export const undoPaymentRequest = (id) => http.delete(`/settlements/${id}`);
