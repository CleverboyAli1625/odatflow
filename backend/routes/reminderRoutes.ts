import { Router } from 'express';
import type { SqliteDB } from '../db.ts';
import { createReminderController } from '../controllers/reminderController.ts';
import { requireAuth } from '../middlewares/authMiddleware.ts';

export function createReminderRoutes(db: SqliteDB): Router {
  const router = Router();
  const controller = createReminderController(db);

  router.use(requireAuth);

  router.get('/', controller.getReminders);
  router.put('/preferences', controller.savePreferences);
  router.post('/check-due', controller.checkDueReminders);
  router.post('/test', controller.sendTestReminder);
  router.patch('/:id/read', controller.readReminder);
  router.post('/read-all', controller.readAllReminders);

  return router;
}
