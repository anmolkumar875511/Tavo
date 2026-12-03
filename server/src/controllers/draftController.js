import { recordChange } from '../services/collabService.js';
import { generateDraft, applyDraft } from '../services/draftService.js';
import { getItinerary } from '../services/itineraryService.js';
import { EVENTS } from '../sockets/events.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { destinationView } from '../views/itineraryView.js';

export const generate = asyncHandler(async (req, res) => {
  const { destinations } = await getItinerary(req.trip._id);
  res.json(
    await generateDraft({
      trip: req.trip,
      destinations: destinations.map(destinationView),
      prompt: req.body.prompt,
    }),
  );
});

export const apply = asyncHandler(async (req, res) => {
  const result = await applyDraft({
    trip: req.trip,
    user: req.user,
    stops: req.body.stops,
    mode: req.body.mode,
  });
  await recordChange({
    tripId: req.trip._id,
    user: req.user,
    event: EVENTS.ITINERARY,
    entity: 'itinerary',
    action: 'drafted',
  });
  res.status(201).json(result);
});
