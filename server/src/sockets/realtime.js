import { presence } from './presenceStore.js';

// The only way the rest of the server talks to sockets. No-op until sockets start (e.g. in tests)
let io = null;

export const setIo = (instance) => {
  io = instance;
};

export const roomName = (tripId) => `trip:${tripId}`;

export const publish = (tripId, event, payload) => {
  io?.to(roomName(tripId)).emit(event, payload);
};

export const closeRoom = (tripId) => {
  io?.in(roomName(tripId)).socketsLeave(roomName(tripId));
  presence.clear(String(tripId));
};
