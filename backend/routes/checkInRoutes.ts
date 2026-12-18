import { Router } from 'express';
import type { PrismaClient } from '@prisma/client';
import { createCheckInController } from '../controllers/checkInController.ts';
import { requireAuth } from '../middlewares/authMiddleware.ts';

export function createCheckInRoutes(prisma: PrismaClient): Router {
  const router = Router();
  const controller = createCheckInController(prisma);

  router.use(requireAuth);

  router.get('/', controller.listAllCheckIns);
  router.put('/:id', controller.editCheckIn);
  router.delete('/:id', controller.removeCheckIn);

  return router;
}
