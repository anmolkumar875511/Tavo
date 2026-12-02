import { http } from './http.js';

const data = (res) => res.data;

export const fetchItinerary = (tripId) =>
  http.get(`/trips/${tripId}/itinerary`).then(data);

export const addDestinationRequest = (tripId, payload) =>
  http.post(`/trips/${tripId}/destinations`, payload).then(data);
export const updateDestinationRequest = ({ id, ...payload }) =>
  http.patch(`/destinations/${id}`, payload).then(data);
export const deleteDestinationRequest = (id) => http.delete(`/destinations/${id}`);
export const reorderDestinationsRequest = (tripId, ids) =>
  http.patch(`/trips/${tripId}/destinations/reorder`, { ids });

export const addActivityRequest = (tripId, payload) =>
  http.post(`/trips/${tripId}/activities`, payload).then(data);
export const updateActivityRequest = ({ id, ...payload }) =>
  http.patch(`/activities/${id}`, payload).then(data);
export const voteActivityRequest = ({ id, value }) =>
  http.put(`/activities/${id}/vote`, { value }).then(data);
export const approveActivityRequest = (id) =>
  http.post(`/activities/${id}/approve`).then(data);
export const deleteActivityRequest = (id) => http.delete(`/activities/${id}`);
export const reorderActivitiesRequest = (tripId, ids) =>
  http.patch(`/trips/${tripId}/activities/reorder`, { ids });
