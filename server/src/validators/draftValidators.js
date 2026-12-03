import { z } from 'zod';
import { ACTIVITY_CATEGORIES } from '../config/constants.js';
import { MAX_STOPS } from '../utils/draftRules.js';

const MAX_ACTIVITIES = 60;

export const generateDraftSchema = z.object({
  prompt: z
    .string()
    .trim()
    .min(10, 'Describe the trip in a few words')
    .max(500, 'Keep it under 500 characters'),
});

const draftActivity = z.object({
  title: z.string().trim().min(1).max(120),
  category: z.enum(ACTIVITY_CATEGORIES),
  start: z.coerce.date(),
  end: z.coerce.date().nullable().optional(),
  cost: z.coerce.number().min(0).max(10_000_000).default(0),
  notes: z.string().trim().max(500).default(''),
});

const draftStop = z.object({
  name: z.string().trim().min(1).max(120),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  arrivalDate: z.coerce.date(),
  departureDate: z.coerce.date(),
  activities: z.array(draftActivity).max(MAX_ACTIVITIES),
});

// Unknown fields (keys, "verified" flags) are dropped, so only known fields can be saved
export const applyDraftSchema = z
  .object({
    mode: z.enum(['plan', 'proposals']),
    stops: z.array(draftStop).min(1).max(MAX_STOPS),
  })
  .refine(
    (draft) => draft.stops.reduce((n, s) => n + s.activities.length, 0) <= MAX_ACTIVITIES,
    {
      message: `A draft can add at most ${MAX_ACTIVITIES} activities`,
      path: ['stops'],
    },
  );
