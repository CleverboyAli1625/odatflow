import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { createApp } from './app.ts';
import { openDatabase } from './db.ts';
import { createPrismaClient } from './prisma/client.ts';
import { seedDatabase } from './seed.ts';
import { startDailyReminderScheduler } from './services/reminderService.ts';

async function startServer() {
  const port = Number(process.env.PORT || 3000);
  const db = openDatabase();
  const prisma = createPrismaClient(db);
  await prisma.$connect();

  seedDatabase(db);

  const app = createApp({ db, prisma, authRateLimitMax: 60 });
  const schedulerTimer = startDailyReminderScheduler(db);
  const distDir = path.resolve(process.cwd(), 'dist');
  const isProd =
    process.env.NODE_ENV === 'production' ||
    (process.env.npm_lifecycle_event === 'start' &&
      fs.existsSync(path.join(distDir, 'index.html')));

  if (isProd) {
    app.use(express.static(distDir));
    app.use((req, res, next) => {
      if (req.method !== 'GET' || req.path.startsWith('/api')) {
        return next();
      }
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const server = app.listen(port, '0.0.0.0', () => {
    console.log(`OdatFlow API http://localhost:${port} portida ishga tushdi`);
  });

  const shutdown = (signal: string) => {
    console.log(`${signal} qabul qilindi, server to'xtatilmoqda...`);
    clearInterval(schedulerTimer);
    server.close(async () => {
      try {
        await prisma.$disconnect();
        db.close();
        process.exit(0);
      } catch (error) {
        console.error('Server resurslarini yopishda xatolik:', error);
        process.exit(1);
      }
    });
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

startServer().catch((error) => {
  console.error('Serverni ishga tushirishda xatolik:', error);
  process.exit(1);
});
