export const TILE_URL = 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png';
export const TILE_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>';
export const WORLD_CENTER = [20, 30];

// Leaflet needs real colors, so read the design token instead of duplicating it
export const cssColor = (token) =>
  `rgb(${getComputedStyle(document.documentElement).getPropertyValue(`--${token}`).trim()})`;
