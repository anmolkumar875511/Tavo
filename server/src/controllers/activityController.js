import { asyncHandler } from '../utils/asyncHandler.js';
import * as itineraryService from '../services/itineraryService.js';
import * as voteService from '../services/voteService.js';
import { recordChange } from '../services/collabService.js';
import { EVENTS } from '../sockets/events.js';
import { eligibleVoters } from '../utils/voteRules.js';
import { activityView } from '../views/itineraryView.js';

const notify = (req, action) =>
  recordChange({
    tripId: req.trip._id,
    user: req.user,
    event: EVENTS.ITINERARY,
    entity: 'activity',
    action,
  });

// Proposals show their vote count, so the view needs to know how many people can vote, and who is asking
const view = (req, activity) =>
  activityView(activity, { eligible: eligibleVoters(req.trip.members), role: req.role });

export const create = asyncHandler(async (req, res) => {
  const activity = await itineraryService.addActivity(req.trip, req.body, req.user.id);
  await notify(req, req.body.status === 'proposed' ? 'proposed' : 'created');
  res.status(201).json(view(req, activity));
});

export const update = asyncHandler(async (req, res) => {
  const activity = await itineraryService.updateActivity(
    req.resource,
    req.trip,
    req.body,
  );
  await notify(req, 'updated');
  res.json(view(req, activity));
});

export const vote = asyncHandler(async (req, res) => {
  const activity = await voteService.castVote(req.resource, req.user.id, req.body.value);
  await notify(req, 'voted');
  res.json(view(req, activity));
});

export const approve = asyncHandler(async (req, res) => {
  const activity = await voteService.approveProposal(req.resource, {
    role: req.role,
    members: req.trip.members,
  });
  await notify(req, 'approved');
  res.json(view(req, activity));
});

export const remove = asyncHandler(async (req, res) => {
  await itineraryService.removeActivity(req.resource);
  await notify(req, 'deleted');
  res.status(204).end();
});

export const reorder = asyncHandler(async (req, res) => {
  await itineraryService.reorderActivities(req.trip._id, req.body.ids);
  await notify(req, 'reordered');
  res.status(204).end();
});
