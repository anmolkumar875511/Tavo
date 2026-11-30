const firstPart = (label) => label.split(',')[0].trim();

export const parseNominatim = (rows) => {
  const seen = new Set();
  const places = [];
  for (const row of rows) {
    const lat = Number(row.lat);
    const lng = Number(row.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || seen.has(row.display_name)) continue;
    seen.add(row.display_name);
    places.push({
      id: String(row.place_id),
      name: row.name || firstPart(row.display_name),
      label: row.display_name,
      country: row.address?.country ?? null,
      lat,
      lng,
    });
  }
  return places;
};
