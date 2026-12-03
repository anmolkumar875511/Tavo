import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { ROLES } from '../config/constants.js';
import * as draftController from '../controllers/draftController.js';
import { requireRole } from '../middlewares/requireRole.js';
import { validate } from '../middlewares/validate.js';
import { applyDraftSchema, generateDraftSchema } from '../validators/draftValidators.js';

// Each draft costs several LLM calls, so drafting has its own, tighter limit
const draftLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 8,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: 'You have made several drafts in a short time. Try again in a few minutes',
  },
});

// Mounted at /trips/:id
const router = Router({ mergeParams: true });
const editor = requireRole(ROLES.EDITOR);

router.post(
  '/draft',
  editor,
  draftLimiter,
  validate(generateDraftSchema),
  draftController.generate,
);
router.post('/draft/apply', editor, validate(applyDraftSchema), draftController.apply);

export default router;
