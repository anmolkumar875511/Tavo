import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { ROLES } from '../config/constants.js';
import * as insightController from '../controllers/insightController.js';
import * as settlementController from '../controllers/settlementController.js';
import { requireRole } from '../middlewares/requireRole.js';
import { validate } from '../middlewares/validate.js';
import {
  optimizeSchema,
  recommendQuerySchema,
  settlePaymentSchema,
} from '../validators/insightValidators.js';

const limiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many requests. Try again in a minute' },
});

// Mounted at /trips/:id
const router = Router({ mergeParams: true });
const viewer = requireRole(ROLES.VIEWER);
const editor = requireRole(ROLES.EDITOR);

router.post('/optimize', limiter, editor, validate(optimizeSchema), insightController.optimize);
router.get('/conflicts', viewer, insightController.conflicts);
router.get('/weather', viewer, insightController.weather);
router.get(
  '/recommendations',
  limiter,
  editor,
  validate(recommendQuerySchema, 'query'),
  insightController.recommendations,
);

router.get('/settlements', viewer, settlementController.state);
router.post('/settlements', editor, validate(settlePaymentSchema), settlementController.record);

export default router;
