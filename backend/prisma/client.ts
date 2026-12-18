import { PrismaClient } from '@prisma/client';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import type { SqliteDB } from '../db.ts';

// Prisma va mavjud SQLite servislar bitta fayldagi ma'lumot bilan ishlaydi.
export function createPrismaClient(db: SqliteDB): PrismaClient {
  if (db.name === ':memory:') {
    throw new Error('Prisma uchun faylli SQLite bazasi kerak');
  }

  const url = pathToFileURL(path.resolve(db.name)).href;
  return new PrismaClient({ datasources: { db: { url } } });
}
