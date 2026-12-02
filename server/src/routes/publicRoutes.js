import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import * as shareController from '../controllers/shareController.js';

// No login here, so a tighter limit than the rest of the API
const limiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many requests. Try again in a minute' },
});

const router = Router();
router.use(limiter);

router.get('/trips/:token', shareController.publicTrip);
router.get('/trips/:token/calendar.ics', shareController.publicCalendar);

export default router;
