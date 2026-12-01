import { z } from 'zod';
import { objectId } from './common.js';

export const optimizeSchema = z.object({
  mode: z.enum(['distance', 'time']).default('distance'),
});

export const recommendQuerySchema = z.object({
  destinationId: objectId,
  day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use a YYYY-MM-DD date'),
});

export const settlePaymentSchema = z
  .object({
    fromUserId: objectId,
    toUserId: objectId,
    amount: z.coerce.number().min(0.01, 'Amount must be more than 0').max(1e9),
  })
  .refine((d) => d.fromUserId !== d.toUserId, { message: 'Payer and receiver must differ' });
