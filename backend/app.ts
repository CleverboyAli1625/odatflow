import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import type { PrismaClient } from '@prisma/client';
import type { SqliteDB } from './db.ts';
import { errorHandler, notFoundHandler } from './middlewares/errorHandler.ts';
import { createAuthRoutes } from './routes/authRoutes.ts';
import { createCheckInRoutes } from './routes/checkInRoutes.ts';
import { createHabitRoutes } from './routes/habitRoutes.ts';
import { createReminderRoutes } from './routes/reminderRoutes.ts';
import { createStatsRoutes } from './routes/statsRoutes.ts';
import { getTashkentDateISO } from './utils/habitStats.ts';

export interface CreateAppOptions {
  db: SqliteDB;
  prisma: PrismaClient;
  authRateLimitMax?: number;
}

export function createApp({
  db,
  prisma,
  authRateLimitMax = 60,
}: CreateAppOptions) {
  const app = express();

  // Reverse proxy (Cloud Run / load balancer) ortida X-Forwarded-For sarlavhasini to'g'ri o'qish
  app.set('trust proxy', 1);

  // Helmet xavfsizlik sarlavhalari
  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false,
      crossOriginOpenerPolicy: false,
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );

  // CORS, cookie va JSON body middleware'lari (Web + Mobile + Expo mosligi)
  const rawCorsOrigin = process.env.CORS_ORIGIN?.trim();
  const allowedOrigins =
    !rawCorsOrigin || rawCorsOrigin === '*'
      ? null
      : rawCorsOrigin
          .split(',')
          .map((o) => o.trim())
          .filter(Boolean);

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || !allowedOrigins || allowedOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(null, false);
      },
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
      credentials: true,
    })
  );
  app.use(cookieParser());
  app.use(express.json({ limit: '100kb' }));

  // Server va baza PRAGMA holatini tekshirish
  app.get('/api/health', (_req, res) => {
    const foreignKeys = db.pragma('foreign_keys', { simple: true });
    const journalMode = db.pragma('journal_mode', { simple: true });
    res.json({
      ok: true,
      db: 'sqlite-wal',
      foreignKeys: Number(foreignKeys) === 1,
      journalMode: String(journalMode).toLowerCase(),
      timezone: 'Asia/Tashkent',
      today: getTashkentDateISO(new Date()),
    });
  });

  // Router -> Controller -> Service qatlamlari
  app.use('/api/auth', createAuthRoutes(db, authRateLimitMax));
  app.use('/api/habits', createHabitRoutes(prisma));
  app.use('/api/checkins', createCheckInRoutes(prisma));
  app.use('/api/stats', createStatsRoutes(prisma));
  app.use('/api/reminders', createReminderRoutes(db));

  // Topilmagan API marshrutlari uchun 404 va markazlashgan errorHandler
  app.use('/api', notFoundHandler);
  app.use('/api', errorHandler);

  return app;
}
