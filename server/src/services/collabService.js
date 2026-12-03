import { Trip } from '../models/Trip.js';
import { EVENTS } from '../sockets/events.js';
import { closeRoom, publish } from '../sockets/realtime.js';
import { logger } from '../utils/logger.js';

const actor = (user) => ({ id: user.id, name: user.name });

// Bumps the trip revision, stamps "last edited by", then tells everyone in the trip room.
// The change already succeeded, so a failure here is logged and never fails the request.
// `extra` adds event details, for example who a member change was about
export const recordChange = async ({ tripId, user, event, entity, action, extra = {} }) => {
  try {
    const at = new Date();
    const trip = await Trip.findByIdAndUpdate(
      tripId,
      { $inc: { version: 1 }, $set: { lastEditedBy: user.id, lastEditedAt: at } },
      { new: true },
    ).select('version');
    if (!trip) return;
    publish(String(tripId), event, {
      tripId: String(tripId),
      entity,
      action,
      version: trip.version,
      by: actor(user),
      at,
      ...extra,
    });
  } catch (error) {
    logger.error('Failed to record change', error);
  }
};

export const announceTripDeleted = ({ tripId, user }) => {
  publish(String(tripId), EVENTS.TRIP, {
    tripId: String(tripId),
    entity: 'trip',
    action: 'deleted',
    by: actor(user),
    at: new Date(),
  });
  closeRoom(tripId);
};
