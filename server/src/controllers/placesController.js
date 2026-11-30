import { asyncHandler } from '../utils/asyncHandler.js';
import { searchPlaces } from '../services/geocodeService.js';

export const search = asyncHandler(async (req, res) => {
  res.json({ results: await searchPlaces(req.query.q) });
});
