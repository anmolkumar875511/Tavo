import { Router } from 'express';
import * as tripController from '../controllers/tripController.js';
import itineraryRoutes from './itineraryRoutes.js';
import tripDraftRoutes from './tripDraftRoutes.js';
import tripMemberRoutes from './tripMemberRoutes.js';
import tripInsightRoutes from './tripInsightRoutes.js';
import tripShareRoutes from './tripShareRoutes.js';
import tripExpenseRoutes from './tripExpenseRoutes.js';
import { auth } from '../middlewares/auth.js';
import { requireRole } from '../middlewares/requireRole.js';
import { validate } from '../middlewares/validate.js';
import { ROLES } from '../config/constants.js';
import {
  createTripSchema,
  joinTripSchema,
  updateTripSchema,
} from '../validators/tripValidators.js';

const router = Router();
router.use(auth);

router.get('/', tripController.list);
router.post('/', validate(createTripSchema), tripController.create);
router.post('/join', validate(joinTripSchema), tripController.join);

router.get('/:id', requireRole(ROLES.VIEWER), tripController.getOne);
router.patch(
  '/:id',
  requireRole(ROLES.OWNER),
  validate(updateTripSchema),
  tripController.update,
);
router.delete('/:id', requireRole(ROLES.OWNER), tripController.remove);

router.use('/:id', itineraryRoutes);
router.use('/:id', tripMemberRoutes);
router.use('/:id', tripExpenseRoutes);
router.use('/:id', tripInsightRoutes);
router.use('/:id', tripDraftRoutes);
router.use('/:id', tripShareRoutes);

export default router;
