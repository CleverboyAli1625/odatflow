import type { NextFunction, Response } from 'express';
import type { SqliteDB } from '../db.ts';
import { AppError } from '../errors/AppError.ts';
import type { AuthenticatedRequest } from '../middlewares/authMiddleware.ts';
import * as reminderService from '../services/reminderService.ts';
import { preferencesSchema, testReminderSchema } from '../validation.ts';

export function createReminderController(db: SqliteDB) {
  return {
    // GET /api/reminders — kunlik eslatmalar ro'yxati va sozlamalar
    getReminders(
      req: AuthenticatedRequest,
      res: Response,
      next: NextFunction
    ): void {
      try {
        const reminders = reminderService.listReminders(db, req.userId!);
        const preferences = reminderService.getPreferences(db, req.userId!);
        res.json({ reminders, preferences });
      } catch (err) {
        next(err);
      }
    },

    // PUT /api/reminders/preferences — kunlik eslatma vaqtini saqlash
    savePreferences(
      req: AuthenticatedRequest,
      res: Response,
      next: NextFunction
    ): void {
      try {
        const data = preferencesSchema.parse(req.body ?? {});
        const preferences = reminderService.updatePreferences(
          db,
          req.userId!,
          data
        );
        res.json({ preferences });
      } catch (err) {
        next(err);
      }
    },

    // POST /api/reminders/check-due — muddati kelgan eslatmalarni yaratish
    checkDueReminders(
      req: AuthenticatedRequest,
      res: Response,
      next: NextFunction
    ): void {
      try {
        const createdCount = reminderService.generateDueRemindersForUser(
          db,
          req.userId!,
          new Date()
        );
        const reminders = reminderService.listReminders(db, req.userId!);
        res.json({ createdCount, reminders });
      } catch (err) {
        next(err);
      }
    },

    // POST /api/reminders/test — sinov eslatmasini yuborish
    sendTestReminder(
      req: AuthenticatedRequest,
      res: Response,
      next: NextFunction
    ): void {
      try {
        const data = testReminderSchema.parse(req.body ?? {});
        const reminder = reminderService.createTestReminder(
          db,
          req.userId!,
          data
        );
        res.status(201).json({ reminder });
      } catch (err) {
        next(err);
      }
    },

    // PATCH /api/reminders/:id/read — eslatmani o'qilgan deb belgilash
    readReminder(
      req: AuthenticatedRequest,
      res: Response,
      next: NextFunction
    ): void {
      try {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id <= 0) {
          throw new AppError('Yaroqsiz eslatma ID', 400, 'BAD_REQUEST');
        }
        const result = reminderService.markReminderRead(db, req.userId!, id);
        res.json(result);
      } catch (err) {
        next(err);
      }
    },

    // POST /api/reminders/read-all — barcha eslatmalarni o'qilgan qilish
    readAllReminders(
      req: AuthenticatedRequest,
      res: Response,
      next: NextFunction
    ): void {
      try {
        const result = reminderService.markAllRemindersRead(db, req.userId!);
        res.json(result);
      } catch (err) {
        next(err);
      }
    },
  };
}
