import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import type { SqliteDB } from '../db.ts';
import { createAuthController } from '../controllers/authController.ts';
import { requireAuth } from '../middlewares/authMiddleware.ts';
import { getClientKey } from '../middlewares/rateLimitKey.ts';

export function createAuthRoutes(db: SqliteDB, rateLimitMax = 60): Router {
  const router = Router();
  const controller = createAuthController(db);

  // /api/auth uchun brute-force himoyasi (rate-limit)
  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: rateLimitMax,
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: getClientKey,
    handler: (_req, res) => {
      res.status(429).json({
        error: {
          code: 'RATE_LIMITED',
          message:
            'Auth so‘rovlari limiti oshdi. Birozdan so‘ng qayta urinib ko‘ring.',
        },
      });
    },
  });

  router.use(authLimiter);

  router.post('/register', controller.register);
  router.post('/login', controller.login);
  router.post('/demo', controller.demo);
  router.post('/refresh', controller.refresh);
  router.post('/logout', controller.logout);
  router.get('/me', requireAuth, controller.me);
  router.put('/me', requireAuth, controller.updateMe);

  return router;
}
