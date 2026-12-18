import { Router } from 'express';
import type { PrismaClient } from '@prisma/client';
import { createStatsController } from '../controllers/statsController.ts';
import { requireAuth, requireRole } from '../middlewares/authMiddleware.ts';

export function createStatsRoutes(prisma: PrismaClient): Router {
  const router = Router();
  const controller = createStatsController(prisma);

  router.use(requireAuth);

  router.get('/summary', controller.getSummaryStats);
  router.get('/admin-overview', requireRole('admin'), controller.getAdminOverview);

  return router;
}
