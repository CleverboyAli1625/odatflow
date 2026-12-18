import type { NextFunction, Response } from 'express';
import type { PrismaClient } from '@prisma/client';
import { AppError } from '../errors/AppError.ts';
import type { AuthenticatedRequest } from '../middlewares/authMiddleware.ts';
import * as habitService from '../services/habitService.ts';
import { createHabitSchema, updateHabitSchema } from '../validation.ts';

function parseId(raw: string | string[] | undefined): number {
  const id = Number(raw);
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError('Yaroqsiz ID parametri', 400, 'BAD_REQUEST');
  }
  return id;
}

export function createHabitController(prisma: PrismaClient) {
  return {
    // GET /api/habits — foydalanuvchi odatlari ro'yxati
    async listHabits(
      req: AuthenticatedRequest,
      res: Response,
      next: NextFunction
    ): Promise<void> {
      try {
        const includeArchived = req.query.includeArchived === 'true';
        const habits = await habitService.getAllHabits(
          prisma,
          req.userId!,
          includeArchived
        );
        res.json({ habits });
      } catch (err) {
        next(err);
      }
    },

    // GET /api/habits/:id — bitta odat tafsiloti (begona odat -> 404)
    async getHabit(
      req: AuthenticatedRequest,
      res: Response,
      next: NextFunction
    ): Promise<void> {
      try {
        const id = parseId(req.params.id);
        const habit = await habitService.getHabitById(prisma, req.userId!, id);
        res.json({ habit });
      } catch (err) {
        next(err);
      }
    },

    // POST /api/habits — yangi odat yaratish
    async createHabit(
      req: AuthenticatedRequest,
      res: Response,
      next: NextFunction
    ): Promise<void> {
      try {
        const data = createHabitSchema.parse(req.body ?? {});
        const habit = await habitService.createHabit(prisma, req.userId!, data);
        res.status(201).json({ habit });
      } catch (err) {
        next(err);
      }
    },

    // PUT /api/habits/:id — odatni tahrirlash
    async updateHabit(
      req: AuthenticatedRequest,
      res: Response,
      next: NextFunction
    ): Promise<void> {
      try {
        const id = parseId(req.params.id);
        const data = updateHabitSchema.parse(req.body ?? {});
        const habit = await habitService.updateHabit(prisma, req.userId!, id, data);
        res.json({ habit });
      } catch (err) {
        next(err);
      }
    },

    // DELETE /api/habits/:id — odatni o'chirish
    async removeHabit(
      req: AuthenticatedRequest,
      res: Response,
      next: NextFunction
    ): Promise<void> {
      try {
        const id = parseId(req.params.id);
        const result = await habitService.deleteHabit(prisma, req.userId!, id);
        res.json(result);
      } catch (err) {
        next(err);
      }
    },
  };
}
