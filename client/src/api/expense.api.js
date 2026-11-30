import { http } from './http.js';

const data = (res) => res.data;

export const fetchExpenses = (tripId) => http.get(`/trips/${tripId}/expenses`).then(data);
export const fetchSummary = (tripId) => http.get(`/trips/${tripId}/summary`).then(data);
export const addExpenseRequest = (tripId, payload) =>
  http.post(`/trips/${tripId}/expenses`, payload).then(data);
export const updateExpenseRequest = ({ id, ...payload }) =>
  http.patch(`/expenses/${id}`, payload).then(data);
export const deleteExpenseRequest = (id) => http.delete(`/expenses/${id}`);
