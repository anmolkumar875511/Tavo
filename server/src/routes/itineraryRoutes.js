import { Router } from 'express';
import { ROLES } from '../config/constants.js';
import * as activityController from '../controllers/activityController.js';
import * as destinationController from '../controllers/destinationController.js';
import * as itineraryController from '../controllers/itineraryController.js';
import { requireRole } from '../middlewares/requireRole.js';
import { validate } from '../middlewares/validate.js';
import {
  createActivitySchema,
  createDestinationSchema,
  reorderSchema,
} from '../validators/itineraryValidators.js';

// Mounted at /trips/:id
const router = Router({ mergeParams: true });
const editor = requireRole(ROLES.EDITOR);

router.get('/itinerary', requireRole(ROLES.VIEWER), itineraryController.get);

router.post('/destinations', editor, validate(createDestinationSchema), destinationController.create);
router.patch('/destinations/reorder', editor, validate(reorderSchema), destinationController.reorder);

router.post('/activities', editor, validate(createActivitySchema), activityController.create);
router.patch('/activities/reorder', editor, validate(reorderSchema), activityController.reorder);

export default router;
