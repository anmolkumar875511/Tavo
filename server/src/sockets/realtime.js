import { EVENTS } from './events.js';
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

// Takes one person out of the trip room (all their tabs), so they stop getting live updates
export const dropUser = async (tripId, userId) => {
  if (!io) return;
  const room = roomName(tripId);
  try {
    const sockets = await io.in(room).fetchSockets();
    sockets
      .filter((socket) => socket.data.user?.id === String(userId))
      .forEach((socket) => {
        socket.leave(room);
        presence.leave(String(tripId), socket.id);
      });
    publish(tripId, EVENTS.PRESENCE, {
      tripId: String(tripId),
      users: presence.list(String(tripId)),
    });
  } catch {
    // The person is already blocked by the role check. Presence fixes itself when they disconnect
  }
};
