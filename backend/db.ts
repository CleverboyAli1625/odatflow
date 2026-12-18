import Database from 'better-sqlite3';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export type SqliteDB = Database.Database;

// Har bir SQLite ulanishida foreign_keys va WAL rejimini majburiy yoqish
export function configurePragmas(db: SqliteDB): void {
  db.pragma('foreign_keys = ON');
  db.pragma('journal_mode = WAL');
}

// odatflow.db dagi 5 ta jadval, CHECK cheklovlari, UNIQUE(habit_id, date) va 3 ta indeks
export function initSchema(db: SqliteDB): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL CHECK(length(trim(name)) > 0),
      email TEXT NOT NULL UNIQUE CHECK(length(trim(email)) > 3),
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'student' CHECK(role IN ('student', 'admin')),
      daily_reminder_time TEXT NOT NULL DEFAULT '09:00' CHECK(daily_reminder_time GLOB '[0-2][0-9]:[0-5][0-9]'),
      reminders_enabled INTEGER NOT NULL DEFAULT 1 CHECK(reminders_enabled IN (0, 1)),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS habits (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      name TEXT NOT NULL CHECK(length(trim(name)) BETWEEN 1 AND 100),
      description TEXT,
      color TEXT NOT NULL DEFAULT '#4CAF50' CHECK(color GLOB '#[0-9a-fA-F][0-9a-fA-F][0-9a-fA-F][0-9a-fA-F][0-9a-fA-F][0-9a-fA-F]'),
      category TEXT NOT NULL DEFAULT 'Salomatlik' CHECK(category IN ('Salomatlik', 'Ta''lim', 'Ish', 'Sport', 'Shaxsiy')),
      frequency TEXT NOT NULL DEFAULT 'daily' CHECK(frequency IN ('daily', 'weekdays', 'weekly')),
      target_per_week INTEGER NOT NULL DEFAULT 7 CHECK(target_per_week BETWEEN 1 AND 7),
      reminder_time TEXT NOT NULL DEFAULT '08:00' CHECK(reminder_time GLOB '[0-2][0-9]:[0-5][0-9]'),
      archived INTEGER NOT NULL DEFAULT 0 CHECK(archived IN (0, 1)),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS check_ins (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      habit_id INTEGER NOT NULL REFERENCES habits(id) ON DELETE CASCADE,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      date TEXT NOT NULL CHECK(date GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
      status TEXT NOT NULL DEFAULT 'completed' CHECK(status IN ('completed', 'skipped')),
      note TEXT,
      mood INTEGER CHECK(mood IS NULL OR mood BETWEEN 1 AND 5),
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(habit_id, date)
    );

    CREATE TABLE IF NOT EXISTS reminders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      habit_id INTEGER REFERENCES habits(id) ON DELETE SET NULL,
      title TEXT NOT NULL CHECK(length(trim(title)) > 0),
      message TEXT NOT NULL CHECK(length(trim(message)) > 0),
      scheduled_time TEXT NOT NULL CHECK(scheduled_time GLOB '[0-2][0-9]:[0-5][0-9]'),
      date TEXT NOT NULL CHECK(date GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
      is_read INTEGER NOT NULL DEFAULT 0 CHECK(is_read IN (0, 1)),
      channel TEXT NOT NULL DEFAULT 'in_app' CHECK(channel IN ('in_app', 'browser_push')),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS refresh_tokens (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      token_hash TEXT NOT NULL UNIQUE,
      expires_at TEXT NOT NULL,
      revoked INTEGER NOT NULL DEFAULT 0 CHECK(revoked IN (0, 1)),
      replaced_by_hash TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_habits_user_archived ON habits(user_id, archived);
    CREATE INDEX IF NOT EXISTS idx_check_ins_user_date ON check_ins(user_id, date);
    CREATE INDEX IF NOT EXISTS idx_reminders_user_date_read ON reminders(user_id, date, is_read);
  `);
}

// Yangi SQLite ulanishini ochish (har ulanishda PRAGMA va sxema tekshiriladi)
export function openDatabase(dbPath?: string): SqliteDB {
  const preferred =
    dbPath ?? process.env.DATABASE_PATH ?? path.resolve(process.cwd(), 'data/odatflow.db');

  let db: SqliteDB;
  try {
    if (preferred !== ':memory:') {
      const dir = path.dirname(path.resolve(preferred));
      fs.mkdirSync(dir, { recursive: true });
    }
    db = new Database(preferred);
  } catch (err) {
    const code = (err as { code?: string })?.code;
    if (!dbPath && (code === 'EACCES' || code === 'EROFS' || code === 'EPERM')) {
      const fallback = path.join(os.tmpdir(), 'odatflow.db');
      console.warn(
        `${preferred} yo'liga yozib bo'lmadi (${code}), vaqtinchalik bazaga o'tilmoqda: ${fallback}`
      );
      db = new Database(fallback);
    } else {
      throw err;
    }
  }

  configurePragmas(db);
  initSchema(db);
  return db;
}
