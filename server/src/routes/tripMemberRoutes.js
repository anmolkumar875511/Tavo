import { Router } from 'express';
import { ROLES } from '../config/constants.js';
import * as memberController from '../controllers/memberController.js';
import { requireRole } from '../middlewares/requireRole.js';
import { validate } from '../middlewares/validate.js';
import { updateMemberRoleSchema } from '../validators/memberValidators.js';

// Mounted at /trips/:id. Only the owner manages who is on the trip
const router = Router({ mergeParams: true });
const owner = requireRole(ROLES.OWNER);

router.patch(
  '/members/:userId',
  owner,
  validate(updateMemberRoleSchema),
  memberController.updateRole,
);
router.delete('/members/:userId', owner, memberController.remove);

export default router;
