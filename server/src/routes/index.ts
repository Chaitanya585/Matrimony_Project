import { Router } from 'express';
import authRouter from './auth.routes.js';
import usersRouter from './users.routes.js';
import workoutsRouter from './workouts.routes.js';
import mealsRouter from './meals.routes.js';
import progressRouter from './progress.routes.js';
import { authMiddleware } from './auth.routes.js';

const router = Router();

// Apply auth middleware to all routes
router.use(authMiddleware);

// Public routes
router.use('/auth', authRouter);

// Protected routes (auth check happens in individual routes or via guards)
router.use('/users', usersRouter);
router.use('/workouts', workoutsRouter);
router.use('/meals', mealsRouter);
router.use('/progress', progressRouter);

// Health check endpoint
router.get('/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    timestamp: new Date().toISOString(),
    service: 'fitness-tracker-api'
  });
});

export default router;
