import { Router } from 'express';
import { ROLES } from '../config/constants.js';
import * as shareController from '../controllers/shareController.js';
import { requireRole } from '../middlewares/requireRole.js';
import { validate } from '../middlewares/validate.js';
import { enableShareSchema } from '../validators/shareValidators.js';

// Mounted at /trips/:id
const router = Router({ mergeParams: true });

router.get('/calendar.ics', requireRole(ROLES.VIEWER), shareController.calendar);
router.post(
  '/share',
  requireRole(ROLES.OWNER),
  validate(enableShareSchema),
  shareController.enable,
);
router.delete('/share', requireRole(ROLES.OWNER), shareController.disable);

export default router;
