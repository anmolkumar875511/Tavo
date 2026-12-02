// What anyone with the link can see. Built field by field, so nothing private slips in:
// no members, emails, invite code, budget, expenses, costs or notes.
export const sharedTripView = ({ trip, destinations, activities }) => ({
  title: trip.title,
  startDate: trip.startDate,
  endDate: trip.endDate,
  destinations: destinations.map((d) => ({
    id: d._id.toString(),
    name: d.name,
    lat: d.lat,
    lng: d.lng,
    order: d.order,
    arrivalDate: d.arrivalDate,
    departureDate: d.departureDate,
  })),
  activities: activities.map((a) => ({
    id: a._id.toString(),
    destinationId: a.destinationId.toString(),
    title: a.title,
    category: a.category,
    start: a.start,
    end: a.end,
    order: a.order,
  })),
});
