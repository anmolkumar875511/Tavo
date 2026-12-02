import { asyncHandler } from '../utils/asyncHandler.js';
import { calendarFileName } from '../utils/icsRules.js';
import { buildSharedCalendar, buildTripCalendar } from '../services/calendarService.js';
import * as shareService from '../services/shareService.js';
import { sharedTripView } from '../views/shareView.js';
import { tripView } from '../views/tripView.js';

const sendCalendar = (res, title, body) => {
  res
    .set('Content-Type', 'text/calendar; charset=utf-8')
    .set('Content-Disposition', `attachment; filename="${calendarFileName(title)}"`)
    .send(body);
};

// ---------- members ----------
export const calendar = asyncHandler(async (req, res) => {
  sendCalendar(res, req.trip.title, await buildTripCalendar(req.trip));
});

export const enable = asyncHandler(async (req, res) => {
  await shareService.enableSharing(req.trip, { regenerate: req.body.regenerate });
  res.json(tripView(req.trip, req.user.id));
});

export const disable = asyncHandler(async (req, res) => {
  await shareService.disableSharing(req.trip);
  res.json(tripView(req.trip, req.user.id));
});

// ---------- anyone with the link ----------
// no-store, so turning a link off takes effect at once and nothing is kept in shared caches
export const publicTrip = asyncHandler(async (req, res) => {
  const shared = await shareService.getSharedTrip(req.params.token);
  res.set('Cache-Control', 'no-store').json(sharedTripView(shared));
});

export const publicCalendar = asyncHandler(async (req, res) => {
  const shared = await shareService.getSharedTrip(req.params.token);
  res.set('Cache-Control', 'no-store');
  sendCalendar(res, shared.trip.title, buildSharedCalendar(shared));
});
