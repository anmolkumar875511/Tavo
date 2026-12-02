import { http } from './http.js';

const data = (res) => res.data;
const asFile = { responseType: 'blob' };

// Trip members
export const enableShareRequest = ({ id, regenerate = false }) =>
  http.post(`/trips/${id}/share`, { regenerate }).then(data);
export const disableShareRequest = (id) => http.delete(`/trips/${id}/share`).then(data);
export const fetchCalendar = (id) =>
  http.get(`/trips/${id}/calendar.ics`, asFile).then(data);

// Anyone with the link
export const fetchSharedTrip = (token) => http.get(`/public/trips/${token}`).then(data);
export const fetchSharedCalendar = (token) =>
  http.get(`/public/trips/${token}/calendar.ics`, asFile).then(data);
