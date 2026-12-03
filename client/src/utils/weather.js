// { enabled, days: { destinationId: [summary] } } becomes { enabled, byDestination: { id: { date: summary } } },
// so a day can look up its weather by date
export const indexWeather = ({ enabled, days }) => ({
  enabled,
  byDestination: Object.fromEntries(
    Object.entries(days).map(([id, list]) => [
      id,
      Object.fromEntries(list.map((d) => [d.date, d])),
    ]),
  ),
});

// Changes whenever a stop is added, moved or re-dated, so the forecast is asked for again
export const weatherSignature = (destinations) =>
  destinations
    .map(
      (d) =>
        `${d.id}:${d.lat},${d.lng}:${d.arrivalDate.slice(0, 10)}:${d.departureDate.slice(0, 10)}`,
    )
    .sort()
    .join('|');
