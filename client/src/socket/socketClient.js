import { io } from 'socket.io-client';
import { useAuthStore } from '../store/authStore.js';

let socket = null;

// One shared connection per logged-in user, created on first use
export const getSocket = () => {
  if (!useAuthStore.getState().token) return null;
  socket ??= io(import.meta.env.VITE_SOCKET_URL ?? 'http://localhost:5000', {
    // Function form: every reconnect sends the latest token
    auth: (send) => send({ token: useAuthStore.getState().token }),
  });
  return socket;
};

export const closeSocket = () => {
  socket?.disconnect();
  socket = null;
};

useAuthStore.subscribe((state) => {
  if (!state.token) closeSocket();
});
