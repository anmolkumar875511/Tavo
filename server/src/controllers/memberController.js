import { asyncHandler } from '../utils/asyncHandler.js';
import * as memberService from '../services/memberService.js';
import { getTripById } from '../services/tripService.js';
import { recordChange } from '../services/collabService.js';
import { dropUser } from '../sockets/realtime.js';
import { EVENTS } from '../sockets/events.js';
import { tripView } from '../views/tripView.js';

const targetOf = (member) => ({
  id: String(member.userId._id),
  name: member.userId.name,
});

const notify = (req, event, action, member, extra = {}) =>
  recordChange({
    tripId: req.trip._id,
    user: req.user,
    event,
    entity: 'member',
    action,
    extra: { target: targetOf(member), ...extra },
  });

const respond = async (req, res) =>
  res.json(tripView(await getTripById(req.trip.id), req.user.id));

export const updateRole = asyncHandler(async (req, res) => {
  const { target, changed } = await memberService.changeRole(
    req.trip,
    req.user.id,
    req.params.userId,
    req.body.role,
  );
  if (changed)
    await notify(req, EVENTS.MEMBER_UPDATED, 'role', target, { role: req.body.role });
  await respond(req, res);
});

export const remove = asyncHandler(async (req, res) => {
  const target = await memberService.removeMember(
    req.trip,
    req.user.id,
    req.params.userId,
  );
  await notify(req, EVENTS.MEMBER_REMOVED, 'removed', target);
  await dropUser(req.trip._id, req.params.userId);
  await respond(req, res);
});
