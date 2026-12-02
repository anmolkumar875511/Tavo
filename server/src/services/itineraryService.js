import { Activity } from '../models/Activity.js';
import { Destination } from '../models/Destination.js';
import { ACTIVITY_STATUS } from '../config/constants.js';
import { AppError } from '../utils/AppError.js';
import { assertFresh } from '../utils/versioning.js';
import { changesProposal, isProposal, openingVotes } from '../utils/voteRules.js';
import { addDays, isSameUtcDay, startOfUtcDay } from '../utils/dates.js';
import {
  activityErrors,
  defaultStayDates,
  sameIdSet,
  stayErrors,
} from '../utils/itineraryRules.js';

const assertNoErrors = (errors) => {
  if (Object.keys(errors).length) {
    throw new AppError('Please check the highlighted fields', 400, errors);
  }
};

const applyOrder = (Model, tripId, ids) =>
  Model.bulkWrite(
    ids.map((id, order) => ({
      updateOne: { filter: { _id: id, tripId }, update: { $set: { order } } },
    })),
  );

// Proposals are still being decided, so conflicts, calendars and share links ask for confirmedOnly.
// "Not proposed" (rather than "confirmed") keeps activities saved before voting existed
export const getItinerary = async (tripId, { confirmedOnly = false } = {}) => {
  const [destinations, activities] = await Promise.all([
    Destination.find({ tripId }).sort('order'),
    Activity.find({
      tripId,
      ...(confirmedOnly && { status: { $ne: ACTIVITY_STATUS.PROPOSED } }),
    }).sort('start order'),
  ]);
  return { destinations, activities };
};

// ---------- destinations ----------
export const addDestination = async (trip, data) => {
  const last = await Destination.findOne({ tripId: trip._id }).sort('-order');
  const defaults = defaultStayDates({
    lastDeparture: last?.departureDate,
    tripStart: trip.startDate,
    tripEnd: trip.endDate,
  });
  const dates = {
    arrivalDate: data.arrivalDate ?? defaults.arrivalDate,
    departureDate: data.departureDate ?? defaults.departureDate,
  };
  assertNoErrors(stayErrors(dates, trip));

  return Destination.create({
    tripId: trip._id,
    name: data.name,
    lat: data.lat,
    lng: data.lng,
    order: last ? last.order + 1 : 0,
    ...dates,
  });
};

export const updateDestination = async (destination, trip, { version, ...changes }) => {
  assertFresh(destination.version, version);
  Object.assign(destination, changes);
  assertNoErrors(stayErrors(destination, trip));
  destination.version += 1;
  return destination.save();
};

export const removeDestination = async (destination) => {
  const { tripId } = destination;
  await Promise.all([
    Activity.deleteMany({ destinationId: destination._id }),
    destination.deleteOne(),
  ]);
  const remaining = await Destination.find({ tripId }).sort('order').select('_id');
  if (remaining.length)
    await applyOrder(
      Destination,
      tripId,
      remaining.map((d) => d._id),
    );
};

export const reorderDestinations = async (tripId, ids) => {
  const existing = await Destination.find({ tripId }).select('_id');
  if (
    !sameIdSet(
      ids,
      existing.map((d) => d.id),
    )
  ) {
    throw new AppError('Reorder must list every destination of this trip once', 400);
  }
  await applyOrder(Destination, tripId, ids);
};

// ---------- activities ----------
const nextActivityOrder = async (tripId, destinationId, start) => {
  const dayStart = startOfUtcDay(start);
  const last = await Activity.findOne({
    tripId,
    destinationId,
    start: { $gte: dayStart, $lt: addDays(dayStart, 1) },
  }).sort('-order');
  return last ? last.order + 1 : 0;
};

export const addActivity = async (trip, data, proposerId = null) => {
  const destination = await Destination.findOne({
    _id: data.destinationId,
    tripId: trip._id,
  });
  if (!destination) throw new AppError('Destination not found', 404);
  assertNoErrors(activityErrors(data, trip));

  const proposed = data.status === ACTIVITY_STATUS.PROPOSED;
  return Activity.create({
    ...data,
    tripId: trip._id,
    order: await nextActivityOrder(trip._id, destination._id, data.start),
    ...(proposed && { proposedBy: proposerId, votes: openingVotes(proposerId) }),
  });
};

export const updateActivity = async (activity, trip, { version, ...changes }) => {
  assertFresh(activity.version, version);
  const merged = {
    start: changes.start ?? activity.start,
    end: changes.end === undefined ? activity.end : changes.end,
  };
  assertNoErrors(activityErrors(merged, trip));

  const movedDay = changes.start && !isSameUtcDay(changes.start, activity.start);
  if (movedDay) {
    activity.order = await nextActivityOrder(
      trip._id,
      activity.destinationId,
      changes.start,
    );
  }
  if (isProposal(activity) && changesProposal(activity, changes)) {
    activity.votes = openingVotes(activity.proposedBy);
  }
  Object.assign(activity, changes);
  activity.version += 1;
  return activity.save();
};

export const removeActivity = (activity) => activity.deleteOne();

export const reorderActivities = async (tripId, ids) => {
  const activities = await Activity.find({ _id: { $in: ids }, tripId });
  if (activities.length !== ids.length || new Set(ids).size !== ids.length) {
    throw new AppError('Some activities were not found in this trip', 400);
  }
  const [first] = activities;
  const sameDay = activities.every(
    (a) =>
      String(a.destinationId) === String(first.destinationId) &&
      isSameUtcDay(a.start, first.start),
  );
  if (!sameDay) throw new AppError('Activities must share one destination and day', 400);
  await applyOrder(Activity, tripId, ids);
};
