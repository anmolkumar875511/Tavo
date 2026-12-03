// Helpers for the draft review screen. The selection is a Set of keys: a stop's key, and
// the keys of its activities. Pure functions, so the screen stays simple.

const keysOf = (stop) => [stop.key, ...stop.activities.map((a) => a.key)];

export const selectAll = (draft) => new Set(draft.stops.flatMap(keysOf));

// Turning a stop off or on takes its activities with it
export const toggleStop = (draft, selected, stopKey) => {
  const stop = draft.stops.find((s) => s.key === stopKey);
  const next = new Set(selected);
  const turnOff = next.has(stopKey);
  keysOf(stop).forEach((key) => (turnOff ? next.delete(key) : next.add(key)));
  return next;
};

export const toggleActivity = (selected, key) => {
  const next = new Set(selected);
  if (next.has(key)) next.delete(key);
  else next.add(key);
  return next;
};

// Only what will really be added: activities of a turned-off stop do not count
export const summarize = (draft, selected) => {
  const stops = draft.stops.filter((s) => selected.has(s.key));
  const activities = stops.flatMap((s) =>
    s.activities.filter((a) => selected.has(a.key)),
  );
  return {
    stops: stops.length,
    activities: activities.length,
    cost: activities.reduce((total, a) => total + a.cost, 0),
  };
};

// What the server needs, without the screen's own fields (keys, labels, verified marks)
export const buildApplyPayload = (draft, selected, mode) => ({
  mode,
  stops: draft.stops
    .filter((s) => selected.has(s.key))
    .map(({ name, lat, lng, arrivalDate, departureDate, activities }) => ({
      name,
      lat,
      lng,
      arrivalDate,
      departureDate,
      activities: activities
        .filter((a) => selected.has(a.key))
        .map(({ title, category, start, end, cost, notes }) => ({
          title,
          category,
          start,
          end,
          cost,
          notes,
        })),
    })),
});

// Activities of one stop, grouped by day, in time order
export const groupByDay = (activities) => {
  const days = new Map();
  for (const activity of [...activities].sort((a, b) => a.start.localeCompare(b.start))) {
    const key = activity.start.slice(0, 10);
    days.set(key, [...(days.get(key) ?? []), activity]);
  }
  return [...days].map(([date, items]) => ({ date, items }));
};
