import { env } from '../../config/env.js';

// Returns a matrix in km (mode "distance") or minutes (mode "time"). Throws on any failure.
export const fetchOsrmMatrix = async (points, mode) => {
  const coordinates = points.map((p) => `${p.lng},${p.lat}`).join(';');
  const url = new URL(`/table/v1/driving/${coordinates}`, env.osrmUrl);
  url.searchParams.set('annotations', mode === 'time' ? 'duration' : 'distance');

  const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`OSRM ${res.status}`);
  const data = await res.json();
  const table = mode === 'time' ? data.durations : data.distances;
  if (data.code !== 'Ok' || !table || table.some((row) => row.some((v) => v == null))) {
    throw new Error('OSRM found no route between these places');
  }
  const scale = mode === 'time' ? 60 : 1000;
  return table.map((row) => row.map((v) => v / scale));
};
