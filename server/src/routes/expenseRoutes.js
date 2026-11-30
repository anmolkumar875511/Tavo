import { Router } from 'express';
import { ROLES } from '../config/constants.js';
import * as expenseController from '../controllers/expenseController.js';
import { auth } from '../middlewares/auth.js';
import { requireResourceRole } from '../middlewares/requireRole.js';
import { validate } from '../middlewares/validate.js';
import { Expense } from '../models/Expense.js';
import { updateExpenseSchema } from '../validators/expenseValidators.js';

const router = Router();
const editor = requireResourceRole(Expense, ROLES.EDITOR);

router.use(auth);
router.patch('/:id', editor, validate(updateExpenseSchema), expenseController.update);
router.delete('/:id', editor, expenseController.remove);

export default router;
