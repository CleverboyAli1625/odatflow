import { Router } from 'express';
import type { PrismaClient } from '@prisma/client';
import { createCheckInController } from '../controllers/checkInController.ts';
import { createHabitController } from '../controllers/habitController.ts';
import { createStatsController } from '../controllers/statsController.ts';
import { requireAuth } from '../middlewares/authMiddleware.ts';

export function createHabitRoutes(prisma: PrismaClient): Router {
  const router = Router();
  const habitController = createHabitController(prisma);
  const checkInController = createCheckInController(prisma);
  const statsController = createStatsController(prisma);

  router.use(requireAuth);

  // Habit CRUD marshrutlari
  router.get('/', habitController.listHabits);
  router.get('/:id', habitController.getHabit);
  router.post('/', habitController.createHabit);
  router.put('/:id', habitController.updateHabit);
  router.delete('/:id', habitController.removeHabit);

  // Odatga bog'langan CheckIn va Statistika marshrutlari
  router.get('/:id/checkins', checkInController.listHabitCheckIns);
  router.post('/:id/checkins', checkInController.addCheckIn);
  router.get('/:id/stats', statsController.getHabitStats);

  return router;
}
