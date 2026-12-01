import { getTripForMember } from '../services/tripService.js';
import { EVENTS } from './events.js';
import { presence } from './presenceStore.js';
import { publish, roomName } from './realtime.js';

const broadcastPresence = (tripId) =>
  publish(tripId, EVENTS.PRESENCE, { tripId, users: presence.list(tripId) });

export const registerTripHandlers = (socket) => {
  const { user } = socket.data;

  const leave = (tripId) => {
    socket.leave(roomName(tripId));
    if (presence.leave(tripId, socket.id)) broadcastPresence(tripId);
  };

  socket.on(EVENTS.JOIN, async (payload, ack = () => {}) => {
    const tripId = String(payload?.tripId ?? '');
    try {
      await getTripForMember(tripId, user.id); // members only, any role
      socket.join(roomName(tripId));
      presence.join(tripId, socket.id, user);
      broadcastPresence(tripId);
      ack({ ok: true, users: presence.list(tripId) });
    } catch {
      ack({ ok: false, message: 'Trip not found' });
    }
  });

  socket.on(EVENTS.LEAVE, (payload) => leave(String(payload?.tripId ?? '')));

  socket.on('disconnect', () => {
    presence.leaveAll(socket.id).forEach(broadcastPresence);
  });
};
