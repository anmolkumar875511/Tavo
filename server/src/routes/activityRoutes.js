import { Router } from 'express';
import { ROLES } from '../config/constants.js';
import * as activityController from '../controllers/activityController.js';
import { auth } from '../middlewares/auth.js';
import { requireResourceRole } from '../middlewares/requireRole.js';
import { validate } from '../middlewares/validate.js';
import { Activity } from '../models/Activity.js';
import { updateActivitySchema, voteSchema } from '../validators/itineraryValidators.js';

const router = Router();
const editor = requireResourceRole(Activity, ROLES.EDITOR);

router.use(auth);
router.patch('/:id', editor, validate(updateActivitySchema), activityController.update);
router.put('/:id/vote', editor, validate(voteSchema), activityController.vote);
router.post('/:id/approve', editor, activityController.approve);
router.delete('/:id', editor, activityController.remove);

export default router;
