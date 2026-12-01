import { AppError } from '../utils/AppError.js';
import { estimateMinutes, haversineMatrix } from '../utils/geo.js';
import { optimizeRoute } from '../utils/routeOptimizer.js';
import { fetchOsrmMatrix } from './routing/osrmClient.js';

const round = (n) => Math.round(n * 10) / 10;

// Preview only. Applying the result goes through the normal destinations reorder endpoint.
export const previewOptimization = async (destinations, mode) => {
  if (destinations.length < 3) {
    throw new AppError('Add at least 3 destinations to optimize the route', 400);
  }
  const points = destinations.map((d) => ({ lat: d.lat, lng: d.lng }));

  let matrix;
  let source = 'osrm';
  try {
    matrix = await fetchOsrmMatrix(points, mode);
  } catch {
    source = 'estimate'; // straight-line fallback so the feature never breaks
    const km = haversineMatrix(points);
    matrix = mode === 'time' ? km.map((row) => row.map(estimateMinutes)) : km;
  }

  const { order, oldCost, newCost } = optimizeRoute(matrix);
  return {
    mode,
    source,
    unit: mode === 'time' ? 'min' : 'km',
    currentTotal: round(oldCost),
    proposedTotal: round(newCost),
    saving: round(oldCost - newCost),
    changed: order.some((index, i) => index !== i),
    currentIds: destinations.map((d) => d.id),
    proposedIds: order.map((index) => destinations[index].id),
  };
};
