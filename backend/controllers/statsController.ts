import type { NextFunction, Response } from 'express';
import type { PrismaClient } from '@prisma/client';
import { AppError } from '../errors/AppError.ts';
import type { AuthenticatedRequest } from '../middlewares/authMiddleware.ts';
import * as statsService from '../services/statsService.ts';

export function createStatsController(prisma: PrismaClient) {
  return {
    // GET /api/habits/:id/stats — bitta odat statistikasi
    async getHabitStats(
      req: AuthenticatedRequest,
      res: Response,
      next: NextFunction
    ): Promise<void> {
      try {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id <= 0) {
          throw new AppError('Yaroqsiz odat ID', 400, 'BAD_REQUEST');
        }
        const stats = await statsService.getHabitStats(prisma, req.userId!, id);
        res.json(stats);
      } catch (err) {
        next(err);
      }
    },

    // GET /api/stats/summary — foydalanuvchining umumiy kunlik statistikasi
    async getSummaryStats(
      req: AuthenticatedRequest,
      res: Response,
      next: NextFunction
    ): Promise<void> {
      try {
        const summary = await statsService.getSummaryStats(prisma, req.userId!);
        res.json(summary);
      } catch (err) {
        next(err);
      }
    },

    // GET /api/stats/admin-overview — faqat adminlar uchun (403 Forbidden namuna himoyasi)
    async getAdminOverview(
      _req: AuthenticatedRequest,
      res: Response,
      next: NextFunction
    ): Promise<void> {
      try {
        const [totalUsers, totalHabits] = await Promise.all([
          prisma.user.count(),
          prisma.habit.count(),
        ]);
        res.json({
          totalUsers,
          totalHabits,
        });
      } catch (err) {
        next(err);
      }
    },
  };
}
