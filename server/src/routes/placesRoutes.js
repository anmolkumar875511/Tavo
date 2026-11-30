import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import * as placesController from '../controllers/placesController.js';
import { auth } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import { searchPlacesSchema } from '../validators/itineraryValidators.js';

const limiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many searches. Slow down for a moment' },
});

const router = Router();

router.use(auth);
router.get('/search', limiter, validate(searchPlacesSchema, 'query'), placesController.search);

export default router;
