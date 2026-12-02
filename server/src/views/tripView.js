import { ROLES } from '../config/constants.js';
import { roleOf } from '../services/tripService.js';

const memberView = (m) => ({
  userId: m.userId._id.toString(),
  name: m.userId.name,
  email: m.userId.email,
  role: m.role,
});

export const tripView = (trip, viewerId) => {
  const myRole = roleOf(trip, viewerId);
  return {
    id: trip._id.toString(),
    title: trip.title,
    startDate: trip.startDate,
    endDate: trip.endDate,
    budget: trip.budget,
    currency: trip.currency,
    members: trip.members.filter((m) => m.userId).map(memberView),
    myRole,
    inviteCode: myRole === ROLES.VIEWER ? undefined : trip.inviteCode,
    // Only the owner manages the public link
    shareToken: myRole === ROLES.OWNER ? (trip.shareToken ?? null) : undefined,
    version: trip.version,
    lastEdit: trip.lastEditedBy?.name
      ? { by: trip.lastEditedBy.name, at: trip.lastEditedAt }
      : null,
    updatedAt: trip.updatedAt,
  };
};
