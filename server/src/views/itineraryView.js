import { ACTIVITY_STATUS } from '../config/constants.js';
import { canApprove, tallyVotes } from '../utils/voteRules.js';

export const destinationView = (d) => ({
  id: d._id.toString(),
  tripId: d.tripId.toString(),
  name: d.name,
  lat: d.lat,
  lng: d.lng,
  order: d.order,
  arrivalDate: d.arrivalDate,
  departureDate: d.departureDate,
  version: d.version,
});

// With context ({ eligible, role }), proposals also carry the tally and whether this viewer can approve.
// The approval rule lives only on the server, so the client never repeats it
export const activityView = (a, context) => {
  const base = {
    id: a._id.toString(),
    tripId: a.tripId.toString(),
    destinationId: a.destinationId.toString(),
    title: a.title,
    category: a.category,
    start: a.start,
    end: a.end,
    cost: a.cost,
    notes: a.notes,
    order: a.order,
    status: a.status ?? ACTIVITY_STATUS.CONFIRMED,
    version: a.version,
  };
  if (base.status !== ACTIVITY_STATUS.PROPOSED) return base;

  const votes = (a.votes ?? []).map((v) => ({
    userId: String(v.userId),
    value: v.value,
  }));
  const tally = context && tallyVotes(votes, context.eligible);
  return {
    ...base,
    proposedBy: a.proposedBy ? String(a.proposedBy) : null,
    votes,
    ...(context && { tally, canApprove: canApprove(context.role, tally) }),
  };
};

export const itineraryView = ({ destinations, activities }, context) => ({
  destinations: destinations.map(destinationView),
  activities: activities.map((a) => activityView(a, context)),
});
