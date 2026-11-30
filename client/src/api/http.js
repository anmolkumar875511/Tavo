import axios from 'axios';
import { useAuthStore } from '../store/authStore.js';

const PUBLIC_PATHS = ['/auth/login', '/auth/register'];

export const http = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? 'http://localhost:5000/api/v1',
});

http.interceptors.request.use((config) => {
  const { token } = useAuthStore.getState();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

http.interceptors.response.use(
  (response) => response,
  (error) => {
    const isPublic = PUBLIC_PATHS.includes(error.config?.url);
    if (error.response?.status === 401 && !isPublic) useAuthStore.getState().clear();
    return Promise.reject(error);
  },
);
