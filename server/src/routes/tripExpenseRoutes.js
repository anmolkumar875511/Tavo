import { Router } from 'express';
import { ROLES } from '../config/constants.js';
import * as expenseController from '../controllers/expenseController.js';
import { requireRole } from '../middlewares/requireRole.js';
import { validate } from '../middlewares/validate.js';
import { createExpenseSchema } from '../validators/expenseValidators.js';

// Mounted at /trips/:id
const router = Router({ mergeParams: true });

router.get('/expenses', requireRole(ROLES.VIEWER), expenseController.list);
router.post('/expenses', requireRole(ROLES.EDITOR), validate(createExpenseSchema), expenseController.create);
router.get('/summary', requireRole(ROLES.VIEWER), expenseController.summary);

export default router;
