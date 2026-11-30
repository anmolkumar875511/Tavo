import 'leaflet/dist/leaflet.css';
import { useEffect } from 'react';
import { MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet';
import { TILE_ATTRIBUTION, TILE_URL, WORLD_CENTER } from './mapConfig.js';
import { MarkerPopup } from './MarkerPopup.jsx';
import { pinIcon } from './pinIcon.js';
import { RouteLayer } from './RouteLayer.jsx';

// Re-fit when the set or order of stops changes, and fly to the selected stop
function Viewport({ destinations, selected }) {
  const map = useMap();
  const signature = destinations.map((d) => `${d.lat},${d.lng}`).join('|');
  const lat = selected?.lat;
  const lng = selected?.lng;

  useEffect(() => {
    const points = signature ? signature.split('|').map((p) => p.split(',').map(Number)) : [];
    if (points.length === 1) map.setView(points[0], 8);
    else if (points.length > 1) map.fitBounds(points, { padding: [56, 56], maxZoom: 10 });
  }, [map, signature]);

  useEffect(() => {
    if (lat === undefined) return;
    map.flyTo([lat, lng], Math.max(map.getZoom(), 9), { duration: 0.6 });
  }, [map, lat, lng]);

  return null;
}

export default function TripMap({ destinations, activities, selectedId, onSelect }) {
  const selected = destinations.find((d) => d.id === selectedId);

  return (
    <div className="relative h-full w-full">
      <MapContainer center={WORLD_CENTER} zoom={2} minZoom={2} className="h-full w-full" worldCopyJump>
        <TileLayer url={TILE_URL} attribution={TILE_ATTRIBUTION} subdomains="abcd" />
        <Viewport destinations={destinations} selected={selected} />
        <RouteLayer destinations={destinations} />
        {destinations.map((destination, index) => (
          <Marker
            key={destination.id}
            position={[destination.lat, destination.lng]}
            icon={pinIcon(index + 1, destination.id === selectedId)}
            eventHandlers={{ click: () => onSelect(destination.id) }}
          >
            <Popup>
              <MarkerPopup
                destination={destination}
                activities={activities.filter((a) => a.destinationId === destination.id)}
              />
            </Popup>
          </Marker>
        ))}
      </MapContainer>
      {destinations.length === 0 && (
        <p className="pointer-events-none absolute inset-x-0 bottom-6 z-[500] mx-auto w-fit rounded-full bg-surface px-4 py-2 text-sm text-muted shadow-soft">
          Added destinations will appear here
        </p>
      )}
    </div>
  );
}
