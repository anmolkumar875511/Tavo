export const TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
export const TILE_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors';
export const WORLD_CENTER = [20, 30];

// Leaflet needs real colors, so read the design token instead of duplicating it
export const cssColor = (token) =>
  `rgb(${getComputedStyle(document.documentElement).getPropertyValue(`--${token}`).trim()})`;
