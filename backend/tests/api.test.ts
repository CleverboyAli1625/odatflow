import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import request from 'supertest';
import { getTashkentDateISO, shiftDaysISO } from '../utils/habitStats.ts';
import { createApp } from '../app.ts';
import { openDatabase, type SqliteDB } from '../db.ts';
import { createPrismaClient } from '../prisma/client.ts';
import { seedDatabase } from '../seed.ts';

function assertErrorFormat(body: unknown, expectedCode?: string) {
  assert.ok(body && typeof body === 'object', 'Xato javobi obyekt bo‘lishi kerak');
  const errObj = (body as { error?: { code?: unknown; message?: unknown } }).error;
  assert.ok(errObj && typeof errObj === 'object', 'Javobda { error } maydoni bo‘lishi kerak');
  assert.equal(typeof errObj.code, 'string', 'error.code satr bo‘lishi kerak');
  assert.equal(typeof errObj.message, 'string', 'error.message satr bo‘lishi kerak');
  assert.ok((errObj.message as string).length > 0, 'error.message bo‘sh bo‘lmasligi kerak');
  if (expectedCode) {
    assert.equal(errObj.code, expectedCode);
  }
}

describe('OdatFlow Backend API integratsion testlari', () => {
  let tmpDir: string;
  let dbPath: string;
  let db: SqliteDB;
  let prisma: ReturnType<typeof createPrismaClient>;
  let app: ReturnType<typeof createApp>;

  let tokenA = '';
  let refreshA = '';
  let userAId = 0;

  let tokenB = '';

  let habitAId = 0;
  let checkInAId = 0;
  let reminderAId = 0;

  const todayISO = getTashkentDateISO(new Date());
  const yesterdayISO = shiftDaysISO(todayISO, -1);
  const tomorrowISO = shiftDaysISO(todayISO, 1);

  before(async () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'odatflow-api-test-'));
    dbPath = path.join(tmpDir, 'test.db');
    db = openDatabase(dbPath);
    prisma = createPrismaClient(db);
    await prisma.$connect();
    app = createApp({ db, prisma, authRateLimitMax: 200 });
  });

  after(async () => {
    await prisma.$disconnect();
    try {
      db.close();
    } catch {
      // ignore if already closed
    }
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('1) Baza PRAGMA (foreign_keys=ON, WAL), 5 jadval, 3 indeks va CHECK cheklovlari ishlaydi', async () => {
    const res = await request(app).get('/api/health').expect(200);
    assert.equal(res.body.ok, true);
    assert.equal(res.body.foreignKeys, true);
    assert.equal(res.body.journalMode, 'wal');
    assert.equal(res.body.timezone, 'Asia/Tashkent');
    assert.equal(res.body.today, todayISO);

    // Helmet xavfsizlik sarlavhalari
    assert.equal(res.headers['x-content-type-options'], 'nosniff');
    assert.ok(res.headers['x-frame-options']);

    const tables = db
      .prepare(
        `SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name`
      )
      .all() as Array<{ name: string }>;
    assert.deepEqual(
      tables.map((t) => t.name),
      ['check_ins', 'habits', 'refresh_tokens', 'reminders', 'users']
    );

    const indexes = db
      .prepare(
        `SELECT name FROM sqlite_master WHERE type = 'index' AND name LIKE 'idx_%' ORDER BY name`
      )
      .all() as Array<{ name: string }>;
    assert.deepEqual(
      indexes.map((i) => i.name),
      ['idx_check_ins_user_date', 'idx_habits_user_archived', 'idx_reminders_user_date_read']
    );

    // CHECK cheklovi noto'g'ri statusni rad etadi
    assert.throws(() => {
      db.prepare(`INSERT INTO users (name, email, password_hash, role) VALUES ('X', 'x@y.uz', 'hash', 'superuser')`).run();
    }, /CHECK constraint failed/);
  });

  it('2) Idempotent seed qayta chaqirilganda dublikat yaratmaydi', () => {
    const first = seedDatabase(db);
    const second = seedDatabase(db);

    assert.equal(first.habitsCount, 3);
    assert.equal(first.checkInsCount, 15);
    assert.equal(first.remindersCount, 2);

    assert.deepEqual(second, first);

    const userCount = (
      db.prepare(`SELECT COUNT(*) AS cnt FROM users WHERE email = 'talaba@odatflow.uz'`).get() as {
        cnt: number;
      }
    ).cnt;
    assert.equal(userCount, 1);
  });

  it('3) Auth: register, bcrypt, SHA-256 refresh token, login, me va dublikat email -> 409', async () => {
    const regA = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Alisher',
        email: 'alisher@test.uz',
        password: 'Password123!',
      })
      .expect(201);

    assert.ok(regA.body.accessToken);
    assert.ok(regA.body.refreshToken);
    assert.equal(regA.body.user.email, 'alisher@test.uz');
    assert.equal(regA.body.user.role, 'student');
    tokenA = regA.body.accessToken;
    refreshA = regA.body.refreshToken;
    userAId = regA.body.user.id;

    // Parol bcrypt hash ko'rinishida saqlanganini tekshirish
    const userRow = db
      .prepare(`SELECT password_hash FROM users WHERE id = ?`)
      .get(userAId) as { password_hash: string };
    assert.notEqual(userRow.password_hash, 'Password123!');
    assert.ok(userRow.password_hash.startsWith('$2'));

    // Refresh token bazada faqat SHA-256 hash ko'rinishida saqlangan
    const expectedHash = crypto.createHash('sha256').update(refreshA).digest('hex');
    const rtRow = db
      .prepare(`SELECT token_hash, revoked FROM refresh_tokens WHERE user_id = ?`)
      .get(userAId) as { token_hash: string; revoked: number };
    assert.notEqual(rtRow.token_hash, refreshA);
    assert.equal(rtRow.token_hash, expectedHash);
    assert.equal(rtRow.revoked, 0);

    // Dublikat email -> 409
    const dupRes = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Alisher 2',
        email: 'alisher@test.uz',
        password: 'Password123!',
      })
      .expect(409);
    assertErrorFormat(dupRes.body, 'CONFLICT');

    // Noto'g'ri parol -> 401
    const badLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'alisher@test.uz', password: 'WrongPassword!' })
      .expect(401);
    assertErrorFormat(badLogin.body, 'INVALID_CREDENTIALS');

    // To'g'ri login -> 200
    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'alisher@test.uz', password: 'Password123!' })
      .expect(200);
    assert.ok(loginRes.body.accessToken);
    tokenA = loginRes.body.accessToken;
    refreshA = loginRes.body.refreshToken;

    // GET /api/auth/me -> 401 (tokensiz) va 200 (token bilan)
    const unauthMe = await request(app).get('/api/auth/me').expect(401);
    assertErrorFormat(unauthMe.body, 'UNAUTHORIZED');

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(200);
    assert.equal(meRes.body.user.email, 'alisher@test.uz');

    const updatedMe = await request(app)
      .put('/api/auth/me')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        name: 'Alisher Navoiy',
        dailyReminderTime: '07:45',
        remindersEnabled: false,
      })
      .expect(200);
    assert.equal(updatedMe.body.user.name, 'Alisher Navoiy');
    assert.equal(updatedMe.body.user.dailyReminderTime, '07:45');
    assert.equal(updatedMe.body.user.remindersEnabled, false);

    // Ikkinchi foydalanuvchi B ni ro'yxatdan o'tkazish
    const regB = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Bobur',
        email: 'bobur@test.uz',
        password: 'Password123!',
      })
      .expect(201);
    tokenB = regB.body.accessToken;
  });

  it('4) Refresh token rotatsiyasi va qayta ishlatish (reuse) aniqlanganda 401', async () => {
    const oldRefresh = refreshA;
    const rotated = await request(app)
      .post('/api/auth/refresh')
      .send({ refreshToken: oldRefresh })
      .expect(200);

    assert.ok(rotated.body.accessToken);
    assert.ok(rotated.body.refreshToken);
    assert.notEqual(rotated.body.refreshToken, oldRefresh);
    const newRefresh = rotated.body.refreshToken as string;

    // Eski tokenni qayta ishlatishga urinish -> 401 REFRESH_TOKEN_REUSED va barcha tokenlar bekor qilinadi
    const reuseRes = await request(app)
      .post('/api/auth/refresh')
      .send({ refreshToken: oldRefresh })
      .expect(401);
    assertErrorFormat(reuseRes.body, 'REFRESH_TOKEN_REUSED');

    // Yangi token ham xavfsizlik uchun bekor qilingan bo'lishi kerak
    const revokedRes = await request(app)
      .post('/api/auth/refresh')
      .send({ refreshToken: newRefresh })
      .expect(401);
    assertErrorFormat(revokedRes.body, 'REFRESH_TOKEN_REUSED');

    // Qayta login va logout testi
    const relogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'alisher@test.uz', password: 'Password123!' })
      .expect(200);
    tokenA = relogin.body.accessToken;

    await request(app)
      .post('/api/auth/logout')
      .send({ refreshToken: relogin.body.refreshToken })
      .expect(200);

    // Demo login testi
    const demoRes = await request(app).post('/api/auth/demo').expect(200);
    assert.equal(demoRes.body.user.email, 'talaba@odatflow.uz');
  });

  it('5) Habit CRUD, validatsiya (400), SQL injection himoyasi va egalik tekshiruvi (404)', async () => {
    // Bo'sh nom -> 400
    const badCreate = await request(app)
      .post('/api/habits')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ name: '   ' })
      .expect(400);
    assertErrorFormat(badCreate.body, 'VALIDATION_ERROR');

    // SQL injection payload oddiy matn sifatida saqlanadi
    const sqliHabit = await request(app)
      .post('/api/habits')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        name: "Kitob'; DROP TABLE habits; --",
        description: 'SQL injection testi',
        color: '#059669',
        category: "Ta'lim",
        frequency: 'daily',
        targetPerWeek: 7,
        reminderTime: '09:00',
      })
      .expect(201);

    assert.equal(sqliHabit.body.habit.name, "Kitob'; DROP TABLE habits; --");
    habitAId = sqliHabit.body.habit.id;

    // Ro'yxatda ko'rinadi
    const listRes = await request(app)
      .get('/api/habits')
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(200);
    assert.equal(listRes.body.habits.length, 1);
    assert.equal(listRes.body.habits[0].doneToday, false);

    // Tafsilot va tahrirlash
    await request(app)
      .get(`/api/habits/${habitAId}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(200);

    const updated = await request(app)
      .put(`/api/habits/${habitAId}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ name: 'Kunlik SQLite mashqi', color: '#0284C7' })
      .expect(200);
    assert.equal(updated.body.habit.name, 'Kunlik SQLite mashqi');

    // Boshqa foydalanuvchi B egalik qila olmaydi -> barchasi 404
    const getB = await request(app)
      .get(`/api/habits/${habitAId}`)
      .set('Authorization', `Bearer ${tokenB}`)
      .expect(404);
    assertErrorFormat(getB.body, 'NOT_FOUND');

    const putB = await request(app)
      .put(`/api/habits/${habitAId}`)
      .set('Authorization', `Bearer ${tokenB}`)
      .send({ name: 'Buzish' })
      .expect(404);
    assertErrorFormat(putB.body, 'NOT_FOUND');

    const delB = await request(app)
      .delete(`/api/habits/${habitAId}`)
      .set('Authorization', `Bearer ${tokenB}`)
      .expect(404);
    assertErrorFormat(delB.body, 'NOT_FOUND');
  });

  it('6) CheckIn CRUD: kelajak sana -> 400, noto‘g‘ri sana -> 400, dublikat -> 409, begona check-in -> 404', async () => {
    // Kelajak sana -> 400 FUTURE_DATE_NOT_ALLOWED
    const futureRes = await request(app)
      .post(`/api/habits/${habitAId}/checkins`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ date: tomorrowISO })
      .expect(400);
    assertErrorFormat(futureRes.body, 'FUTURE_DATE_NOT_ALLOWED');

    // Mavjud bo'lmagan kalendar sanasi -> 400
    const badDateRes = await request(app)
      .post(`/api/habits/${habitAId}/checkins`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ date: '2025-02-29' })
      .expect(400);
    assertErrorFormat(badDateRes.body, 'VALIDATION_ERROR');

    // Kecha va bugun check-in qo'shish
    await request(app)
      .post(`/api/habits/${habitAId}/checkins`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ date: yesterdayISO, status: 'completed', mood: 4 })
      .expect(201);

    const todayCheckIn = await request(app)
      .post(`/api/habits/${habitAId}/checkins`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ date: todayISO, status: 'completed', note: 'Yaxshi ketmoqda', mood: 5 })
      .expect(201);
    checkInAId = todayCheckIn.body.checkIn.id;

    // Shu kunga qayta check-in -> 409 CONFLICT
    const dupCheckIn = await request(app)
      .post(`/api/habits/${habitAId}/checkins`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ date: todayISO })
      .expect(409);
    assertErrorFormat(dupCheckIn.body, 'CONFLICT');

    // Check-in ro'yxatlari va tahrirlash
    const habitCheckIns = await request(app)
      .get(`/api/habits/${habitAId}/checkins`)
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(200);
    assert.equal(habitCheckIns.body.checkIns.length, 2);

    const allCheckIns = await request(app)
      .get('/api/checkins')
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(200);
    assert.equal(allCheckIns.body.checkIns.length, 2);

    const edited = await request(app)
      .put(`/api/checkins/${checkInAId}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ note: 'Yangilangan izoh', mood: 5 })
      .expect(200);
    assert.equal(edited.body.checkIn.note, 'Yangilangan izoh');

    // Boshqa foydalanuvchi B odat check-in va statsiga kira olmaydi -> 404
    await request(app)
      .get(`/api/habits/${habitAId}/checkins`)
      .set('Authorization', `Bearer ${tokenB}`)
      .expect(404);
    await request(app)
      .post(`/api/habits/${habitAId}/checkins`)
      .set('Authorization', `Bearer ${tokenB}`)
      .send({ date: todayISO })
      .expect(404);
    await request(app)
      .put(`/api/checkins/${checkInAId}`)
      .set('Authorization', `Bearer ${tokenB}`)
      .send({ note: 'Hujum' })
      .expect(404);
    await request(app)
      .delete(`/api/checkins/${checkInAId}`)
      .set('Authorization', `Bearer ${tokenB}`)
      .expect(404);

    // Check-in o'chirish
    await request(app)
      .delete(`/api/checkins/${checkInAId}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(200);
  });

  it('7) Statistika va RBAC (403): habit stats, summary va admin-overview', async () => {
    // Kechagi check-in qolgan, bugungi o'chirilgan -> streak uzilmaydi (currentStreak = 1)
    const habitStats = await request(app)
      .get(`/api/habits/${habitAId}/stats`)
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(200);

    assert.equal(habitStats.body.currentStreak, 1);
    assert.equal(habitStats.body.longestStreak, 1);
    assert.equal(habitStats.body.last7Days.length, 7);

    // Boshqa foydalanuvchi B statsni ko'ra olmaydi -> 404
    await request(app)
      .get(`/api/habits/${habitAId}/stats`)
      .set('Authorization', `Bearer ${tokenB}`)
      .expect(404);

    // Summary stats
    const summary = await request(app)
      .get('/api/stats/summary')
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(200);
    assert.equal(summary.body.date, todayISO);
    assert.equal(summary.body.totalHabits, 1);
    assert.equal(summary.body.doneTodayCount, 0);
    assert.equal(summary.body.completionRateToday, 0);
    assert.equal(summary.body.activeStreaks, 1);
    assert.equal(summary.body.last7Days.length, 7);
    assert.equal(summary.body.habitBreakdown.length, 1);
    assert.equal(summary.body.habitBreakdown[0].doneLast7Days, 1);

    // Oddiy student admin-overview ga kira olmaydi -> 403 FORBIDDEN
    const forbidden = await request(app)
      .get('/api/stats/admin-overview')
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(403);
    assertErrorFormat(forbidden.body, 'FORBIDDEN');
  });

  it('8) Reminders CRUD va egalik tekshiruvi', async () => {
    await request(app)
      .put(`/api/habits/${habitAId}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ reminderTime: '00:00' })
      .expect(200);

    const prefs = await request(app)
      .put('/api/reminders/preferences')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ dailyReminderTime: '00:00', remindersEnabled: true })
      .expect(200);
    assert.equal(prefs.body.preferences.dailyReminderTime, '00:00');

    const dueRes = await request(app)
      .post('/api/reminders/check-due')
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(200);
    assert.ok(dueRes.body.createdCount >= 1);

    const testRem = await request(app)
      .post('/api/reminders/test')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ habitId: habitAId, title: 'Sinov eslatma' })
      .expect(201);
    reminderAId = testRem.body.reminder.id;

    // Boshqa foydalanuvchi B o'qilgan qila olmaydi -> 404
    const remReadB = await request(app)
      .patch(`/api/reminders/${reminderAId}/read`)
      .set('Authorization', `Bearer ${tokenB}`)
      .expect(404);
    assertErrorFormat(remReadB.body, 'NOT_FOUND');

    // Alisher o'qilgan qiladi -> 200
    await request(app)
      .patch(`/api/reminders/${reminderAId}/read`)
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(200);

    await request(app)
      .post('/api/reminders/read-all')
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(200);

    const listRem = await request(app)
      .get('/api/reminders')
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(200);
    assert.ok(listRem.body.reminders.every((r: { isRead: boolean }) => r.isRead === true));

    // Odat o'chirilganda CASCADE orqali uning check-inlari ham o'chadi
    await request(app)
      .delete(`/api/habits/${habitAId}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(200);
    const remainingCheckIns = db
      .prepare(`SELECT COUNT(*) AS cnt FROM check_ins WHERE habit_id = ?`)
      .get(habitAId) as { cnt: number };
    assert.equal(remainingCheckIns.cnt, 0);
  });

  it('9) Xato formatlari (400 noto‘g‘ri JSON, 404 mavjud bo‘lmagan route, 429 rate-limit, 500 internal error)', async () => {
    // Noto'g'ri JSON -> 400 INVALID_JSON
    const badJson = await request(app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"email": "broken"')
      .expect(400);
    assertErrorFormat(badJson.body, 'INVALID_JSON');

    // Mavjud bo'lmagan endpoint -> 404 NOT_FOUND
    const missingRoute = await request(app).get('/api/non-existent-endpoint').expect(404);
    assertErrorFormat(missingRoute.body, 'NOT_FOUND');

    // Rate-limit /api/auth ga -> 429 RATE_LIMITED (X-Forwarded-For va Forwarded sarlavhalari bilan)
    const limitedDb = openDatabase(':memory:');
    try {
      seedDatabase(limitedDb);
      const limitedApp = createApp({
        db: limitedDb,
        prisma,
        authRateLimitMax: 2,
      });
      await request(limitedApp)
        .post('/api/auth/demo')
        .set('X-Forwarded-For', '198.51.100.10')
        .set('Forwarded', 'for=198.51.100.10;proto=https')
        .expect(200);
      await request(limitedApp)
        .post('/api/auth/demo')
        .set('X-Forwarded-For', '198.51.100.10')
        .set('Forwarded', 'for=198.51.100.10;proto=https')
        .expect(200);
      const rateLimited = await request(limitedApp)
        .post('/api/auth/demo')
        .set('X-Forwarded-For', '198.51.100.10')
        .set('Forwarded', 'for=198.51.100.10;proto=https')
        .expect(429);
      assertErrorFormat(rateLimited.body, 'RATE_LIMITED');

      // Boshqa mijoz IP manzili Forwarded sarlavhasi orqali alohida hisoblanadi
      await request(limitedApp)
        .post('/api/auth/demo')
        .set('X-Forwarded-For', '198.51.100.11')
        .set('Forwarded', 'for="[2001:db8:cafe::17]:4711"')
        .expect(200);
    } finally {
      limitedDb.close();
    }

    // 500 INTERNAL_ERROR tekshiruvi: yopilgan DB bilan so'rov yuborish
    const brokenDb = openDatabase(':memory:');
    const brokenApp = createApp({ db: brokenDb, prisma });
    brokenDb.close();
    const internalErr = await request(brokenApp).post('/api/auth/demo').expect(500);
    assertErrorFormat(internalErr.body, 'INTERNAL_ERROR');
  });
});
