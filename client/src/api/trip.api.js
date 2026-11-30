import { http } from './http.js';

const data = (res) => res.data;

export const fetchTrips = () => http.get('/trips').then(data);
export const fetchTrip = (id) => http.get(`/trips/${id}`).then(data);
export const createTripRequest = (payload) => http.post('/trips', payload).then(data);
export const updateTripRequest = ({ id, ...payload }) =>
  http.patch(`/trips/${id}`, payload).then(data);
export const deleteTripRequest = (id) => http.delete(`/trips/${id}`);
export const joinTripRequest = (inviteCode) => http.post('/trips/join', { inviteCode }).then(data);
