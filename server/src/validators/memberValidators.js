import { z } from 'zod';
import { ASSIGNABLE_ROLES } from '../config/constants.js';

export const updateMemberRoleSchema = z.object({
  role: z.enum(ASSIGNABLE_ROLES, {
    errorMap: () => ({ message: 'Choose editor or viewer' }),
  }),
});
