import type { SqliteDB } from '../db.ts';
import { AppError } from '../errors/AppError.ts';
import {
  getTashkentDateISO,
  getTashkentTimeHHMM,
  isReminderDue,
} from '../utils/habitStats.ts';

interface DbReminderRow {
  id: number;
  user_id: number;
  habit_id: number | null;
  habit_name?: string | null;
  title: string;
  message: string;
  scheduled_time: string;
  date: string;
  is_read: number;
  channel: 'in_app' | 'browser_push';
  created_at: string;
}

function mapReminderRow(r: DbReminderRow) {
  return {
    id: r.id,
    habitId: r.habit_id,
    habitName: r.habit_name ?? null,
    title: r.title,
    message: r.message,
    scheduledTime: r.scheduled_time,
    date: r.date,
    isRead: r.is_read === 1,
    channel: r.channel,
    createdAt: r.created_at,
  };
}

// Foydalanuvchi eslatma sozlamalarini olish
export function getPreferences(db: SqliteDB, userId: number) {
  const row = db
    .prepare(
      `SELECT id, daily_reminder_time, reminders_enabled FROM users WHERE id = ?`
    )
    .get(userId) as
    | { id: number; daily_reminder_time: string; reminders_enabled: number }
    | undefined;

  if (!row) {
    throw new AppError('Foydalanuvchi topilmadi', 404, 'NOT_FOUND');
  }

  return {
    id: row.id,
    dailyReminderTime: row.daily_reminder_time,
    remindersEnabled: row.reminders_enabled === 1,
  };
}

// Foydalanuvchi eslatma sozlamalarini yangilash
export function updatePreferences(
  db: SqliteDB,
  userId: number,
  input: { dailyReminderTime: string; remindersEnabled: boolean }
) {
  db.prepare(
    `UPDATE users SET daily_reminder_time = ?, reminders_enabled = ? WHERE id = ?`
  ).run(input.dailyReminderTime, input.remindersEnabled ? 1 : 0, userId);

  return getPreferences(db, userId);
}

// Muddati kelgan odatlar uchun Toshkent vaqti bo'yicha eslatma yaratish
export function generateDueRemindersForUser(
  db: SqliteDB,
  userId: number,
  now: Date = new Date()
): number {
  const prefs = getPreferences(db, userId);
  if (!prefs.remindersEnabled) return 0;

  const todayISO = getTashkentDateISO(now);
  const currentHHMM = getTashkentTimeHHMM(now);

  const activeHabits = db
    .prepare(
      `SELECT id, name, reminder_time FROM habits WHERE user_id = ? AND archived = 0`
    )
    .all(userId) as Array<{ id: number; name: string; reminder_time: string }>;

  const completedToday = db
    .prepare(
      `SELECT habit_id FROM check_ins WHERE user_id = ? AND date = ? AND status = 'completed'`
    )
    .all(userId, todayISO) as Array<{ habit_id: number }>;
  const completedSet = new Set(completedToday.map((c) => c.habit_id));

  const existingToday = db
    .prepare(
      `SELECT habit_id FROM reminders WHERE user_id = ? AND date = ? AND habit_id IS NOT NULL`
    )
    .all(userId, todayISO) as Array<{ habit_id: number }>;
  const remindedSet = new Set(existingToday.map((r) => r.habit_id));

  const insertStmt = db.prepare(
    `INSERT INTO reminders (user_id, habit_id, title, message, scheduled_time, date, is_read, channel)
     VALUES (?, ?, ?, ?, ?, ?, 0, 'in_app')`
  );

  let createdCount = 0;
  for (const habit of activeHabits) {
    const alreadyDone = completedSet.has(habit.id);
    if (
      !remindedSet.has(habit.id) &&
      isReminderDue(habit.reminder_time, currentHHMM, alreadyDone)
    ) {
      insertStmt.run(
        userId,
        habit.id,
        `${habit.name} — kunlik eslatma`,
        `Rejalashtirilgan vaqt (${habit.reminder_time}) keldi. Bugungi check-in ni belgilang.`,
        habit.reminder_time,
        todayISO
      );
      createdCount += 1;
    }
  }

  return createdCount;
}

export function generateDueRemindersForAllUsers(
  db: SqliteDB,
  now: Date = new Date()
): number {
  const users = db
    .prepare(`SELECT id FROM users WHERE reminders_enabled = 1`)
    .all() as Array<{ id: number }>;

  let total = 0;
  for (const u of users) {
    total += generateDueRemindersForUser(db, u.id, now);
  }
  return total;
}

export function listReminders(db: SqliteDB, userId: number) {
  generateDueRemindersForUser(db, userId, new Date());

  const rows = db
    .prepare(
      `SELECT r.*, h.name AS habit_name
       FROM reminders r
       LEFT JOIN habits h ON h.id = r.habit_id
       WHERE r.user_id = ?
       ORDER BY r.is_read ASC, r.date DESC, r.id DESC
       LIMIT 50`
    )
    .all(userId) as DbReminderRow[];

  return rows.map(mapReminderRow);
}

export function createTestReminder(
  db: SqliteDB,
  userId: number,
  input: { habitId?: number | null; title?: string; message?: string },
  now: Date = new Date()
) {
  const todayISO = getTashkentDateISO(now);
  const currentHHMM = getTashkentTimeHHMM(now);

  if (input.habitId) {
    const habit = db
      .prepare(`SELECT id FROM habits WHERE id = ? AND user_id = ?`)
      .get(input.habitId, userId) as { id: number } | undefined;
    if (!habit) {
      throw new AppError('Bog‘langan odat topilmadi', 404, 'NOT_FOUND');
    }
  }

  const result = db
    .prepare(
      `INSERT INTO reminders (user_id, habit_id, title, message, scheduled_time, date, is_read, channel)
       VALUES (?, ?, ?, ?, ?, ?, 0, 'browser_push')`
    )
    .run(
      userId,
      input.habitId ?? null,
      input.title ?? 'Kunlik odat eslatmasi',
      input.message ??
        'Bugungi rejalashtirilgan odatlaringizni bajarib, check-in qilish vaqti keldi.',
      currentHHMM,
      todayISO
    );

  const created = db
    .prepare(
      `SELECT r.*, h.name AS habit_name
       FROM reminders r
       LEFT JOIN habits h ON h.id = r.habit_id
       WHERE r.id = ?`
    )
    .get(Number(result.lastInsertRowid)) as DbReminderRow;

  return mapReminderRow(created);
}

export function markReminderRead(
  db: SqliteDB,
  userId: number,
  id: number
) {
  const result = db
    .prepare(`UPDATE reminders SET is_read = 1 WHERE id = ? AND user_id = ?`)
    .run(id, userId);

  if (result.changes === 0) {
    throw new AppError('Eslatma topilmadi', 404, 'NOT_FOUND');
  }
  return { ok: true, id };
}

export function markAllRemindersRead(db: SqliteDB, userId: number) {
  db.prepare(`UPDATE reminders SET is_read = 1 WHERE user_id = ?`).run(userId);
  return { ok: true };
}

export function startDailyReminderScheduler(db: SqliteDB): NodeJS.Timeout {
  const runTick = () => {
    try {
      generateDueRemindersForAllUsers(db, new Date());
    } catch (err) {
      console.error('Eslatma rejalashtiruvchisida xatolik:', err);
    }
  };

  runTick();
  return setInterval(runTick, 60 * 1000);
}
