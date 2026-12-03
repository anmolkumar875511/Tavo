import { http } from './http.js';

const data = (res) => res.data;

// A draft takes several AI calls, so it gets more time than a normal request
export const generateDraftRequest = ({ tripId, prompt }) =>
  http.post(`/trips/${tripId}/draft`, { prompt }, { timeout: 90_000 }).then(data);

export const applyDraftRequest = ({ tripId, ...payload }) =>
  http.post(`/trips/${tripId}/draft/apply`, payload).then(data);
