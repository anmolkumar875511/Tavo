import { z } from 'zod';

export const enableShareSchema = z.object({
  regenerate: z.boolean().default(false),
});
