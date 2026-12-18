import type { NextFunction, Response } from 'express';
import type { PrismaClient } from '@prisma/client';
import { AppError } from '../errors/AppError.ts';
import type { AuthenticatedRequest } from '../middlewares/authMiddleware.ts';
import * as checkInService from '../services/checkInService.ts';
import { createCheckInSchema, updateCheckInSchema } from '../validation.ts';

function parseId(raw: string | string[] | undefined): number {
  const id = Number(raw);
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError('Yaroqsiz ID parametri', 400, 'BAD_REQUEST');
  }
  return id;
}

export function createCheckInController(prisma: PrismaClient) {
  return {
    // GET /api/checkins — foydalanuvchining barcha check-inlari
    async listAllCheckIns(
      req: AuthenticatedRequest,
      res: Response,
      next: NextFunction
    ): Promise<void> {
      try {
        const checkIns = await checkInService.getAllCheckIns(prisma, req.userId!);
        res.json({ checkIns });
      } catch (err) {
        next(err);
      }
    },

    // GET /api/habits/:id/checkins — muayyan odatning check-in belgilari
    async listHabitCheckIns(
      req: AuthenticatedRequest,
      res: Response,
      next: NextFunction
    ): Promise<void> {
      try {
        const habitId = parseId(req.params.id);
        const checkIns = await checkInService.getHabitCheckIns(
          prisma,
          req.userId!,
          habitId
        );
        res.json({ checkIns });
      } catch (err) {
        next(err);
      }
    },

    // POST /api/habits/:id/checkins — kunni bajarilgan deb belgilash
    async addCheckIn(
      req: AuthenticatedRequest,
      res: Response,
      next: NextFunction
    ): Promise<void> {
      try {
        const habitId = parseId(req.params.id);
        const data = createCheckInSchema.parse(req.body ?? {});
        const checkIn = await checkInService.createCheckIn(
          prisma,
          req.userId!,
          habitId,
          data
        );
        res.status(201).json({ checkIn });
      } catch (err) {
        next(err);
      }
    },

    // PUT /api/checkins/:id — mavjud belgini tahrirlash
    async editCheckIn(
      req: AuthenticatedRequest,
      res: Response,
      next: NextFunction
    ): Promise<void> {
      try {
        const id = parseId(req.params.id);
        const data = updateCheckInSchema.parse(req.body ?? {});
        const checkIn = await checkInService.updateCheckIn(prisma, req.userId!, id, data);
        res.json({ checkIn });
      } catch (err) {
        next(err);
      }
    },

    // DELETE /api/checkins/:id — belgini bekor qilish
    async removeCheckIn(
      req: AuthenticatedRequest,
      res: Response,
      next: NextFunction
    ): Promise<void> {
      try {
        const id = parseId(req.params.id);
        const result = await checkInService.deleteCheckIn(prisma, req.userId!, id);
        res.json(result);
      } catch (err) {
        next(err);
      }
    },
  };
}
