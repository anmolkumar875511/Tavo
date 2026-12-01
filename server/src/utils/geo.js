const EARTH_RADIUS_KM = 6371;
export const AVG_SPEED_KMH = 50;

const rad = (degrees) => (degrees * Math.PI) / 180;

export const haversineKm = (a, b) => {
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(h));
};

export const haversineMatrix = (points) => points.map((a) => points.map((b) => haversineKm(a, b)));

export const estimateMinutes = (km) => (km / AVG_SPEED_KMH) * 60;
