import { z } from 'zod';
import { CURRENCIES } from '../config/constants.js';

const title = z.string().trim().min(2, 'Give your trip a name').max(80, 'Use at most 80 characters');
const date = z.coerce.date({ invalid_type_error: 'Pick a valid date' });
const budget = z.coerce.number().min(0, 'Budget cannot be negative').max(1e9, 'Budget is too large');
const currency = z.enum(CURRENCIES, { errorMap: () => ({ message: 'Choose a supported currency' }) });

export const createTripSchema = z.object({
  title,
  startDate: date,
  endDate: date,
  budget: budget.default(0),
  currency: currency.default('INR'),
});

export const updateTripSchema = createTripSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, { message: 'Nothing to update' });

export const joinTripSchema = z.object({
  inviteCode: z
    .string()
    .trim()
    .toUpperCase()
    .length(8, 'Invite codes have 8 characters'),
});
