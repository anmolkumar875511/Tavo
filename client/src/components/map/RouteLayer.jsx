import { Polyline } from 'react-leaflet';
import { cssColor } from './mapConfig.js';

export function RouteLayer({ destinations }) {
  if (destinations.length < 2) return null;
  return (
    <Polyline
      positions={destinations.map((d) => [d.lat, d.lng])}
      pathOptions={{ color: cssColor('accent'), weight: 3, opacity: 0.8, dashArray: '2 8', lineCap: 'round' }}
    />
  );
}
