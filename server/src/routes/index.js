import { Router } from 'express';
import authRoutes from './authRoutes.js';
import activityRoutes from './activityRoutes.js';
import expenseRoutes from './expenseRoutes.js';
import destinationRoutes from './destinationRoutes.js';
import placesRoutes from './placesRoutes.js';
import publicRoutes from './publicRoutes.js';
import settlementRoutes from './settlementRoutes.js';
import tripRoutes from './tripRoutes.js';

const router = Router();

router.get('/health', (_req, res) => res.json({ status: 'ok' }));
router.use('/auth', authRoutes);
router.use('/trips', tripRoutes);
router.use('/destinations', destinationRoutes);
router.use('/activities', activityRoutes);
router.use('/expenses', expenseRoutes);
router.use('/settlements', settlementRoutes);
router.use('/places', placesRoutes);
router.use('/public', publicRoutes);

export default router;
