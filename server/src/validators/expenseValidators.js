import { z } from 'zod';
import { EXPENSE_CATEGORIES } from '../config/constants.js';
import { objectId } from './common.js';

const splitAmong = z
  .array(
    z.object({
      userId: objectId,
      share: z.coerce.number().min(0, 'Share cannot be negative').max(1e9).optional(),
    }),
  )
  .min(1, 'Pick at least one person')
  .max(50)
  .optional();

const fields = {
  title: z.string().trim().min(1, 'Enter a title').max(120, 'Use at most 120 characters'),
  amount: z.coerce
    .number({ invalid_type_error: 'Enter an amount' })
    .min(0.01, 'Amount must be more than 0')
    .max(1e9, 'Amount is too large'),
  category: z.enum(EXPENSE_CATEGORIES),
  paidBy: z.string().regex(/^[a-f\d]{24}$/i, 'Pick a trip member'),
  date: z.coerce.date({ invalid_type_error: 'Pick a valid date' }),
};

export const createExpenseSchema = z.object({
  title: fields.title,
  amount: fields.amount,
  date: fields.date,
  category: fields.category.default('other'),
  paidBy: fields.paidBy.optional(),
  splitAmong,
});

export const updateExpenseSchema = z
  .object({
    ...Object.fromEntries(Object.entries(fields).map(([key, schema]) => [key, schema.optional()])),
    splitAmong,
    version: z.coerce.number().int().min(1).optional(),
  })
  .refine((data) => Object.keys(data).some((key) => key !== 'version'), {
    message: 'Nothing to update',
  });
