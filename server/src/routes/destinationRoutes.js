import { Router } from 'express';
import { ROLES } from '../config/constants.js';
import * as destinationController from '../controllers/destinationController.js';
import { auth } from '../middlewares/auth.js';
import { requireResourceRole } from '../middlewares/requireRole.js';
import { validate } from '../middlewares/validate.js';
import { Destination } from '../models/Destination.js';
import { updateDestinationSchema } from '../validators/itineraryValidators.js';

const router = Router();
const editor = requireResourceRole(Destination, ROLES.EDITOR);

router.use(auth);
router.patch('/:id', editor, validate(updateDestinationSchema), destinationController.update);
router.delete('/:id', editor, destinationController.remove);

export default router;
