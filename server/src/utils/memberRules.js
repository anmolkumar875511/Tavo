import { ROLES } from '../config/constants.js';

// Pure rules for managing trip members. No database.

export const memberOf = (members, userId) =>
  members.find((m) => String(m.userId?._id ?? m.userId) === String(userId)) ?? null;

// Returns { status, message } when the owner may not change this person, or null when it is fine
export const manageError = ({ members, actorId, targetId }) => {
  const target = memberOf(members, targetId);
  if (!target) return { status: 404, message: 'This person is not on the trip' };
  if (String(actorId) === String(targetId) || target.role === ROLES.OWNER) {
    return { status: 400, message: "The owner's role cannot be changed or removed" };
  }
  return null;
};

// A viewer cannot vote, so votes left over from before a demotion or removal must go
export const losesVote = (role) => role !== ROLES.EDITOR && role !== ROLES.OWNER;
