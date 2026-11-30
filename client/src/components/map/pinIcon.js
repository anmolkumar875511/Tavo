import L from 'leaflet';

export const pinIcon = (number, selected) =>
  L.divIcon({
    className: '',
    html: `<div class="tavo-pin${selected ? ' tavo-pin--active' : ''}">${number}</div>`,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
    popupAnchor: [0, -18],
  });
