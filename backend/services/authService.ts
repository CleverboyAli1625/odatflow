import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import type { SqliteDB } from '../db.ts';
import { AppError } from '../errors/AppError.ts';

export interface SafeUser {
  id: number;
  name: string;
  email: string;
  role: 'student' | 'admin';
  dailyReminderTime: string;
  remindersEnabled: boolean;
  createdAt: string;
}

interface DbUserRow {
  id: number;
  name: string;
  email: string;
  password_hash: string;
  role: 'student' | 'admin';
  daily_reminder_time: string;
  reminders_enabled: number;
  created_at: string;
}

interface DbRefreshRow {
  id: number;
  user_id: number;
  token_hash: string;
  expires_at: string;
  revoked: number;
}

const REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function getJwtSecret(): string {
  return process.env.JWT_SECRET || 'odatflow-dev-secret-change-in-production';
}

function toSafeUser(row: DbUserRow): SafeUser {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    dailyReminderTime: row.daily_reminder_time,
    remindersEnabled: row.reminders_enabled === 1,
    createdAt: row.created_at,
  };
}

export function hashPassword(password: string): string {
  return bcrypt.hashSync(password, 10);
}

export function verifyPassword(password: string, hash: string): boolean {
  return bcrypt.compareSync(password, hash);
}

// Refresh token bazada faqat SHA-256 hash ko'rinishida saqlanadi
export function hashRefreshToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

export function signAccessToken(user: Pick<SafeUser, 'id' | 'role'>): string {
  return jwt.sign({ userId: user.id, role: user.role }, getJwtSecret(), {
    expiresIn: '15m',
  });
}

export function verifyAccessToken(token: string): {
  userId: number;
  role: 'student' | 'admin';
} {
  try {
    const decoded = jwt.verify(token, getJwtSecret()) as {
      userId?: number;
      role?: 'student' | 'admin';
    };
    if (!decoded || typeof decoded.userId !== 'number') {
      throw new AppError('Yaroqsiz avtorizatsiya tokeni', 401, 'UNAUTHORIZED');
    }
    return {
      userId: decoded.userId,
      role: decoded.role === 'admin' ? 'admin' : 'student',
    };
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw new AppError(
      'Avtorizatsiya tokeni yaroqsiz yoki muddati tugagan',
      401,
      'UNAUTHORIZED'
    );
  }
}

function createRefreshTokenRecord(db: SqliteDB, userId: number): string {
  const rawToken = crypto.randomBytes(48).toString('hex');
  const tokenHash = hashRefreshToken(rawToken);
  const expiresAt = new Date(Date.now() + REFRESH_TTL_MS).toISOString();

  db.prepare(
    `INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES (?, ?, ?)`
  ).run(userId, tokenHash, expiresAt);

  return rawToken;
}

export function registerUser(
  db: SqliteDB,
  input: { name: string; email: string; password: string }
) {
  const email = input.email.trim().toLowerCase();
  const existing = db
    .prepare(`SELECT id FROM users WHERE email = ?`)
    .get(email) as { id: number } | undefined;

  if (existing) {
    throw new AppError(
      'Ushbu email manzili bilan foydalanuvchi allaqachon ro‘yxatdan o‘tgan',
      409,
      'CONFLICT'
    );
  }

  const passwordHash = hashPassword(input.password);
  const result = db
    .prepare(
      `INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, 'student')`
    )
    .run(input.name.trim(), email, passwordHash);

  const userRow = db
    .prepare(`SELECT * FROM users WHERE id = ?`)
    .get(Number(result.lastInsertRowid)) as DbUserRow;

  const user = toSafeUser(userRow);
  const accessToken = signAccessToken(user);
  const refreshToken = createRefreshTokenRecord(db, user.id);

  return { user, accessToken, refreshToken };
}

export function loginUser(
  db: SqliteDB,
  input: { email: string; password: string }
) {
  const email = input.email.trim().toLowerCase();
  const userRow = db
    .prepare(`SELECT * FROM users WHERE email = ?`)
    .get(email) as DbUserRow | undefined;

  if (!userRow || !verifyPassword(input.password, userRow.password_hash)) {
    throw new AppError(
      'Email yoki parol noto‘g‘ri',
      401,
      'INVALID_CREDENTIALS'
    );
  }

  const user = toSafeUser(userRow);
  const accessToken = signAccessToken(user);
  const refreshToken = createRefreshTokenRecord(db, user.id);

  return { user, accessToken, refreshToken };
}

// Refresh tokenni rotatsiya qilish (qayta ishlatilsa barcha tokenlarni bekor qiladi)
export function rotateRefreshToken(db: SqliteDB, rawRefreshToken: string) {
  if (!rawRefreshToken) {
    throw new AppError('Refresh token topilmadi', 401, 'UNAUTHORIZED');
  }

  const incomingHash = hashRefreshToken(rawRefreshToken);
  const tokenRow = db
    .prepare(`SELECT * FROM refresh_tokens WHERE token_hash = ?`)
    .get(incomingHash) as DbRefreshRow | undefined;

  if (!tokenRow) {
    throw new AppError('Yaroqsiz refresh token', 401, 'UNAUTHORIZED');
  }

  // Qayta ishlatilgan (revoked) refresh token aniqlansa, foydalanuvchining barcha sessiyalari yopiladi
  if (tokenRow.revoked === 1) {
    db.prepare(`UPDATE refresh_tokens SET revoked = 1 WHERE user_id = ?`).run(
      tokenRow.user_id
    );
    throw new AppError(
      'Refresh token qayta ishlatildi — xavfsizlik uchun qayta kiring',
      401,
      'REFRESH_TOKEN_REUSED'
    );
  }

  if (new Date(tokenRow.expires_at).getTime() <= Date.now()) {
    db.prepare(`UPDATE refresh_tokens SET revoked = 1 WHERE id = ?`).run(
      tokenRow.id
    );
    throw new AppError(
      'Refresh token muddati tugagan',
      401,
      'UNAUTHORIZED'
    );
  }

  const userRow = db
    .prepare(`SELECT * FROM users WHERE id = ?`)
    .get(tokenRow.user_id) as DbUserRow | undefined;
  if (!userRow) {
    throw new AppError('Foydalanuvchi topilmadi', 401, 'UNAUTHORIZED');
  }

  const newRawToken = crypto.randomBytes(48).toString('hex');
  const newHash = hashRefreshToken(newRawToken);
  const newExpiresAt = new Date(Date.now() + REFRESH_TTL_MS).toISOString();

  const rotateTx = db.transaction(() => {
    db.prepare(
      `UPDATE refresh_tokens SET revoked = 1, replaced_by_hash = ? WHERE id = ?`
    ).run(newHash, tokenRow.id);

    db.prepare(
      `INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES (?, ?, ?)`
    ).run(userRow.id, newHash, newExpiresAt);
  });

  rotateTx();

  const user = toSafeUser(userRow);
  const accessToken = signAccessToken(user);
  return { user, accessToken, refreshToken: newRawToken };
}

export function revokeRefreshToken(db: SqliteDB, rawRefreshToken?: string): void {
  if (!rawRefreshToken) return;
  const tokenHash = hashRefreshToken(rawRefreshToken);
  db.prepare(`UPDATE refresh_tokens SET revoked = 1 WHERE token_hash = ?`).run(
    tokenHash
  );
}

export function getUserById(db: SqliteDB, userId: number): SafeUser {
  const row = db
    .prepare(`SELECT * FROM users WHERE id = ?`)
    .get(userId) as DbUserRow | undefined;

  if (!row) {
    throw new AppError('Foydalanuvchi topilmadi', 401, 'UNAUTHORIZED');
  }
  return toSafeUser(row);
}

export function updateUserProfile(
  db: SqliteDB,
  userId: number,
  input: {
    name?: string;
    dailyReminderTime?: string;
    remindersEnabled?: boolean;
  }
): SafeUser {
  const existing = db
    .prepare(`SELECT * FROM users WHERE id = ?`)
    .get(userId) as DbUserRow | undefined;

  if (!existing) {
    throw new AppError('Foydalanuvchi topilmadi', 401, 'UNAUTHORIZED');
  }

  const nextName =
    input.name !== undefined ? input.name.trim() : existing.name;
  const nextTime = input.dailyReminderTime ?? existing.daily_reminder_time;
  const nextEnabled =
    input.remindersEnabled !== undefined
      ? input.remindersEnabled
        ? 1
        : 0
      : existing.reminders_enabled;

  db.prepare(
    `UPDATE users SET name = ?, daily_reminder_time = ?, reminders_enabled = ? WHERE id = ?`
  ).run(nextName, nextTime, nextEnabled, userId);

  return getUserById(db, userId);
}

export function loginDemoAccount(db: SqliteDB) {
  const demoRow = db
    .prepare(`SELECT * FROM users WHERE email = ?`)
    .get('talaba@odatflow.uz') as DbUserRow | undefined;

  if (!demoRow) {
    throw new AppError('Demo foydalanuvchi topilmadi', 404, 'NOT_FOUND');
  }

  const user = toSafeUser(demoRow);
  const accessToken = signAccessToken(user);
  const refreshToken = createRefreshTokenRecord(db, user.id);
  return { user, accessToken, refreshToken };
}
