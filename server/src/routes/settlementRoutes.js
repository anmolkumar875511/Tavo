import { Router } from 'express';
import { ROLES } from '../config/constants.js';
import * as settlementController from '../controllers/settlementController.js';
import { auth } from '../middlewares/auth.js';
import { requireResourceRole } from '../middlewares/requireRole.js';
import { Settlement } from '../models/Settlement.js';

const router = Router();

router.use(auth);
router.delete('/:id', requireResourceRole(Settlement, ROLES.EDITOR), settlementController.undo);

export default router;
