import { http } from './http.js';

export const registerRequest = (payload) =>
  http.post('/auth/register', payload).then((res) => res.data);

export const loginRequest = (payload) =>
  http.post('/auth/login', payload).then((res) => res.data);

export const meRequest = () => http.get('/auth/me').then((res) => res.data.user);
