import { z } from 'zod';
import { ACTIVITY_CATEGORIES, ACTIVITY_STATUS, VOTE } from '../config/constants.js';
import { objectId } from './common.js';

const date = z.coerce.date({ invalid_type_error: 'Pick a valid date' });
const name = z
  .string()
  .trim()
  .min(1, 'Enter a name')
  .max(120, 'Use at most 120 characters');
const version = z.coerce.number().int().min(1).optional();
const nonEmpty = (data) => Object.keys(data).some((key) => key !== 'version');

export const reorderSchema = z.object({ ids: z.array(objectId).min(1).max(200) });

export const searchPlacesSchema = z.object({
  q: z.string().trim().min(3, 'Type at least 3 letters').max(100),
});

export const createDestinationSchema = z.object({
  name,
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
  arrivalDate: date.optional(),
  departureDate: date.optional(),
});

export const updateDestinationSchema = z
  .object({
    name: name.optional(),
    arrivalDate: date.optional(),
    departureDate: date.optional(),
    version,
  })
  .refine(nonEmpty, { message: 'Nothing to update' });

const activityFields = {
  title: z.string().trim().min(1, 'Enter a title').max(120, 'Use at most 120 characters'),
  category: z.enum(ACTIVITY_CATEGORIES),
  start: date,
  end: date.nullable(),
  cost: z.coerce.number().min(0, 'Cost cannot be negative').max(1e9),
  notes: z.string().trim().max(500, 'Use at most 500 characters'),
};

export const createActivitySchema = z.object({
  destinationId: objectId,
  title: activityFields.title,
  start: activityFields.start,
  category: activityFields.category.default('sightseeing'),
  end: activityFields.end.optional(),
  cost: activityFields.cost.default(0),
  notes: activityFields.notes.default(''),
  status: z.enum(Object.values(ACTIVITY_STATUS)).default(ACTIVITY_STATUS.CONFIRMED),
});

// 0 takes the vote back
export const voteSchema = z.object({
  value: z.union([z.literal(VOTE.UP), z.literal(VOTE.DOWN), z.literal(0)], {
    errorMap: () => ({ message: 'Vote 1 (yes), -1 (no) or 0 (clear)' }),
  }),
});

export const updateActivitySchema = z
  .object({
    ...Object.fromEntries(
      Object.entries(activityFields).map(([k, v]) => [k, v.optional()]),
    ),
    version,
  })
  .refine(nonEmpty, { message: 'Nothing to update' });
