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

export const activityView = (a) => ({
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
  version: a.version,
});

export const itineraryView = ({ destinations, activities }) => ({
  destinations: destinations.map(destinationView),
  activities: activities.map(activityView),
});
