import 'dotenv/config';
import { pathToFileURL } from 'node:url';
import { openDatabase, type SqliteDB } from './db.ts';
import { hashPassword } from './services/authService.ts';
import { getTashkentDateISO, shiftDaysISO } from './utils/habitStats.ts';

// Idempotent seed: qayta ishga tushirilganda dublikat yozuvlar yaratmaydi
export function seedDatabase(db: SqliteDB): {
  userId: number;
  habitsCount: number;
  checkInsCount: number;
  remindersCount: number;
} {
  const todayISO = getTashkentDateISO(new Date());
  const daysAgo = (days: number) => shiftDaysISO(todayISO, -days);

  const tx = db.transaction(() => {
    const demoEmail = 'talaba@odatflow.uz';
    const existingUser = db
      .prepare(`SELECT id FROM users WHERE email = ?`)
      .get(demoEmail) as { id: number } | undefined;

    let userId: number;
    if (existingUser) {
      userId = existingUser.id;
    } else {
      const passwordHash = hashPassword('Talaba123!');
      const res = db
        .prepare(
          `INSERT INTO users (name, email, password_hash, role, daily_reminder_time, reminders_enabled)
           VALUES (?, ?, ?, 'student', '08:30', 1)`
        )
        .run('Azizbek Talaba', demoEmail, passwordHash);
      userId = Number(res.lastInsertRowid);
    }

    const ensureHabit = (h: {
      name: string;
      description: string;
      color: string;
      category: string;
      frequency: string;
      targetPerWeek: number;
      reminderTime: string;
    }): number => {
      const found = db
        .prepare(`SELECT id FROM habits WHERE user_id = ? AND name = ?`)
        .get(userId, h.name) as { id: number } | undefined;

      if (found) return found.id;

      const res = db
        .prepare(
          `INSERT INTO habits (user_id, name, description, color, category, frequency, target_per_week, reminder_time)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          userId,
          h.name,
          h.description,
          h.color,
          h.category,
          h.frequency,
          h.targetPerWeek,
          h.reminderTime
        );
      return Number(res.lastInsertRowid);
    };

    const habit1Id = ensureHabit({
      name: 'Tonggi 20 daqiqa yugurish',
      description: 'Ochiq havoda yengil kardio va cho‘zilish mashqlari',
      color: '#4CAF50',
      category: 'Sport',
      frequency: 'daily',
      targetPerWeek: 6,
      reminderTime: '07:00',
    });

    const habit2Id = ensureHabit({
      name: 'Node.js va SQLite amaliyoti',
      description: 'REST API, router-controller-service va test yozish mashqlari',
      color: '#0284C7',
      category: "Ta'lim",
      frequency: 'weekdays',
      targetPerWeek: 5,
      reminderTime: '19:00',
    });

    const habit3Id = ensureHabit({
      name: '30 bet kitob o‘qish',
      description: 'Uyqudan oldin telefonsiz sokin mutolaa vaqti',
      color: '#D97706',
      category: 'Shaxsiy',
      frequency: 'daily',
      targetPerWeek: 7,
      reminderTime: '21:30',
    });

    // 15 ta check-in: UNIQUE(habit_id, date) tufayli INSERT OR IGNORE dublikat qo'shmaydi
    const insertCheckIn = db.prepare(
      `INSERT OR IGNORE INTO check_ins (habit_id, user_id, date, status, note, mood)
       VALUES (?, ?, ?, 'completed', ?, ?)`
    );

    const checkIns: Array<[number, string, string, number]> = [
      // 1-odat: kechagacha 5 kunlik uzluksiz seriya (bugun hali belgilanmagan)
      [habit1Id, daysAgo(1), 'Ertalab tetik holda yugurildi', 5],
      [habit1Id, daysAgo(2), '3 km masofa bosib o‘tildi', 5],
      [habit1Id, daysAgo(3), 'Yomg‘irga qaramay bajarildi', 4],
      [habit1Id, daysAgo(4), 'Yengil mashq', 4],
      [habit1Id, daysAgo(5), 'Boshlang‘ich kun', 4],
      [habit1Id, daysAgo(8), 'Hafta boshi mashqi', 4],

      // 2-odat: bugun va oxirgi kunlar
      [habit2Id, daysAgo(0), 'SQLite PRAGMA va testlar yozildi', 5],
      [habit2Id, daysAgo(1), 'Service qatlami ajratildi', 5],
      [habit2Id, daysAgo(2), 'Express xatolar nazorati yozildi', 4],
      [habit2Id, daysAgo(3), 'SQLite sxemasi tuzildi', 4],
      [habit2Id, daysAgo(6), 'REST API asoslari', 4],

      // 3-odat: 4 ta check-in
      [habit3Id, daysAgo(0), 'Yangi bob tugatildi', 5],
      [habit3Id, daysAgo(2), '35 bet o‘qildi', 4],
      [habit3Id, daysAgo(3), 'Tinch muhitda mutolaa', 4],
      [habit3Id, daysAgo(5), 'Foydali qaydlar olindi', 4],
    ];

    for (const [habitId, date, note, mood] of checkIns) {
      insertCheckIn.run(habitId, userId, date, note, mood);
    }

    const ensureReminder = (r: {
      habitId: number;
      title: string;
      message: string;
      scheduledTime: string;
    }) => {
      const exists = db
        .prepare(
          `SELECT id FROM reminders WHERE user_id = ? AND habit_id = ? AND date = ? AND title = ?`
        )
        .get(userId, r.habitId, todayISO, r.title) as
        | { id: number }
        | undefined;
      if (exists) return;

      db.prepare(
        `INSERT INTO reminders (user_id, habit_id, title, message, scheduled_time, date, is_read, channel)
         VALUES (?, ?, ?, ?, ?, ?, 0, 'in_app')`
      ).run(
        userId,
        r.habitId,
        r.title,
        r.message,
        r.scheduledTime,
        todayISO
      );
    };

    ensureReminder({
      habitId: habit1Id,
      title: 'Tonggi 20 daqiqa yugurish — eslatma',
      message:
        'Kechagi 5 kunlik seriyangizni saqlab qolish uchun bugun ham yugurishni belgilang.',
      scheduledTime: '07:00',
    });

    ensureReminder({
      habitId: habit2Id,
      title: 'Node.js va SQLite amaliyoti',
      message:
        'Kechki amaliyot vaqti yaqinlashmoqda — rejadagi endpointlarni sinab ko‘ring.',
      scheduledTime: '19:00',
    });

    const habitsCount = (
      db
        .prepare(`SELECT COUNT(*) AS cnt FROM habits WHERE user_id = ?`)
        .get(userId) as { cnt: number }
    ).cnt;

    const checkInsCount = (
      db
        .prepare(`SELECT COUNT(*) AS cnt FROM check_ins WHERE user_id = ?`)
        .get(userId) as { cnt: number }
    ).cnt;

    const remindersCount = (
      db
        .prepare(`SELECT COUNT(*) AS cnt FROM reminders WHERE user_id = ?`)
        .get(userId) as { cnt: number }
    ).cnt;

    return { userId, habitsCount, checkInsCount, remindersCount };
  });

  return tx();
}

const isDirectRun =
  typeof process.argv[1] === 'string' &&
  import.meta.url === pathToFileURL(process.argv[1]).href;

if (isDirectRun) {
  const db = openDatabase();
  try {
    const summary = seedDatabase(db);
    console.log(
      `Idempotent seed yakunlandi: user=${summary.userId}, habits=${summary.habitsCount}, check_ins=${summary.checkInsCount}, reminders=${summary.remindersCount}`
    );
  } finally {
    db.close();
  }
}
