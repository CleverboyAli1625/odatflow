import test from 'node:test';
import assert from 'node:assert/strict';
import { isReminderDue } from '../../../backend/utils/habitStats.ts';
import {
  buildCategoryBreakdown,
  buildHabit30DayCalendar,
  buildHabitWeeklyCompletion,
  buildMoodTrend,
  buildWeeklyChartData,
  computeAverageMood,
  computeHabitStreak,
  computeOverallCompletionRate,
  getTashkentDateISO,
  getTashkentTimeHHMM,
  isValidISODate,
  shiftDaysISO,
} from './habitStats';
import type { CheckIn, Habit } from '../types/habit';

const TODAY = '2026-11-15';

function makeHabit(id: number, archived = false): Habit {
  return {
    id,
    name: `Odat ${id}`,
    description: '',
    category: 'Salomatlik',
    frequency: 'daily',
    targetPerWeek: 7,
    reminderTime: '08:00',
    color: '#059669',
    archived,
    createdAt: '2026-10-01T00:00:00Z',
  };
}

function makeCheckIn(
  habitId: number,
  date: string,
  status: 'completed' | 'skipped' = 'completed',
  mood: number | null = 4
): CheckIn {
  return {
    id: Math.floor(Math.random() * 100000),
    habitId,
    date,
    status,
    note: '',
    mood,
    createdAt: `${date}T09:00:00Z`,
  };
}

// --- 10+ Streak va sana chegara holatlari unit testlari ---

test('1. Bo‘sh ro‘yxat uchun streak 0 qaytaradi', () => {
  const stats = computeHabitStreak([], TODAY);
  assert.equal(stats.currentStreak, 0);
  assert.equal(stats.longestStreak, 0);
  assert.equal(stats.totalCompleted, 0);
});

test('2. Bitta kun: faqat bugun belgilangan bo‘lsa streak 1', () => {
  const stats = computeHabitStreak(
    [{ date: TODAY, status: 'completed' }],
    TODAY
  );
  assert.equal(stats.currentStreak, 1);
  assert.equal(stats.longestStreak, 1);
  assert.equal(stats.totalCompleted, 1);
});

test('3. Bitta kun: bugun belgilanmagan, faqat kecha belgilangan bo‘lsa streak uzilmaydi (1)', () => {
  const stats = computeHabitStreak(
    [{ date: shiftDaysISO(TODAY, -1), status: 'completed' }],
    TODAY
  );
  assert.equal(stats.currentStreak, 1);
  assert.equal(stats.longestStreak, 1);
});

test('4. "skipped" holati bugun bo‘lsa kechagi seriyani uzadi (currentStreak = 0)', () => {
  const checkIns = [
    { date: TODAY, status: 'skipped' as const },
    { date: shiftDaysISO(TODAY, -1), status: 'completed' as const },
    { date: shiftDaysISO(TODAY, -2), status: 'completed' as const },
  ];
  const stats = computeHabitStreak(checkIns, TODAY);
  assert.equal(stats.currentStreak, 0);
  assert.equal(stats.longestStreak, 2);
  assert.equal(stats.totalCompleted, 2);
});

test('5. Oraliqda "skipped" bo‘lsa seriya bo‘linadi', () => {
  const checkIns = [
    { date: TODAY, status: 'completed' as const },
    { date: shiftDaysISO(TODAY, -1), status: 'skipped' as const },
    { date: shiftDaysISO(TODAY, -2), status: 'completed' as const },
    { date: shiftDaysISO(TODAY, -3), status: 'completed' as const },
  ];
  const stats = computeHabitStreak(checkIns, TODAY);
  assert.equal(stats.currentStreak, 1);
  assert.equal(stats.longestStreak, 2);
});

test('6. Oraliqdagi bo‘shliq (gap): joriy va eng uzun seriyani to‘g‘ri ajratadi', () => {
  const checkIns = [
    { date: TODAY, status: 'completed' as const },
    { date: shiftDaysISO(TODAY, -1), status: 'completed' as const },
    // -2 bo'shliq
    { date: shiftDaysISO(TODAY, -3), status: 'completed' as const },
    { date: shiftDaysISO(TODAY, -4), status: 'completed' as const },
    { date: shiftDaysISO(TODAY, -5), status: 'completed' as const },
    { date: shiftDaysISO(TODAY, -6), status: 'completed' as const },
  ];
  const stats = computeHabitStreak(checkIns, TODAY);
  assert.equal(stats.currentStreak, 2);
  assert.equal(stats.longestStreak, 4);
  assert.equal(stats.totalCompleted, 6);
});

test('7. Oy almashishida seriya uzluksiz davom etadi (31-yanvar -> 1-fevral)', () => {
  const end = '2026-02-02';
  const checkIns = [
    { date: '2026-01-30', status: 'completed' as const },
    { date: '2026-01-31', status: 'completed' as const },
    { date: '2026-02-01', status: 'completed' as const },
    { date: '2026-02-02', status: 'completed' as const },
  ];
  const stats = computeHabitStreak(checkIns, end);
  assert.equal(stats.currentStreak, 4);
  assert.equal(stats.longestStreak, 4);
});

test('8. Yil almashishida seriya uzluksiz davom etadi (31-dekabr -> 1-yanvar)', () => {
  const end = '2026-01-02';
  const checkIns = [
    { date: '2025-12-30', status: 'completed' as const },
    { date: '2025-12-31', status: 'completed' as const },
    { date: '2026-01-01', status: 'completed' as const },
    { date: '2026-01-02', status: 'completed' as const },
  ];
  const stats = computeHabitStreak(checkIns, end);
  assert.equal(stats.currentStreak, 4);
  assert.equal(stats.longestStreak, 4);
});

test('9. Kabisa yili (2024-02-29) va oddiy yil fevral chegara sanalari', () => {
  const leapStats = computeHabitStreak(
    [
      { date: '2024-02-28', status: 'completed' },
      { date: '2024-02-29', status: 'completed' },
      { date: '2024-03-01', status: 'completed' },
    ],
    '2024-03-01'
  );
  assert.equal(leapStats.currentStreak, 3);
  assert.equal(leapStats.longestStreak, 3);

  const nonLeapStats = computeHabitStreak(
    [
      { date: '2025-02-28', status: 'completed' },
      { date: '2025-03-01', status: 'completed' },
    ],
    '2025-03-01'
  );
  assert.equal(nonLeapStats.currentStreak, 2);
  assert.equal(isValidISODate('2024-02-29'), true);
  assert.equal(isValidISODate('2025-02-29'), false);
  assert.equal(isValidISODate('2026-04-31'), false);
});

test('10. frequency="weekdays" da shanba-yakshanba hisobga olinmaydi', () => {
  // 2026-11-12 = Payshanba, 2026-11-13 = Juma, 14 = Shanba, 15 = Yakshanba, 2026-11-16 = Dushanba
  const monday = '2026-11-16';
  const checkIns = [
    { date: '2026-11-12', status: 'completed' as const },
    { date: '2026-11-13', status: 'completed' as const },
    // 14 Shanba va 15 Yakshanba belgilanmagan, bugun Dushanba ham hali belgilanmagan
  ];
  const preserved = computeHabitStreak(checkIns, monday, 'weekdays');
  assert.equal(preserved.currentStreak, 2);
  assert.equal(preserved.longestStreak, 2);

  // Shanba kuni tasodifan belgilansa ham weekdays hisobiga kirmaydi
  const withWeekend = computeHabitStreak(
    [...checkIns, { date: '2026-11-14', status: 'completed' }],
    monday,
    'weekdays'
  );
  assert.equal(withWeekend.currentStreak, 2);
  assert.equal(withWeekend.totalCompleted, 2);

  // Juma o'tkazib yuborilib faqat Payshanba va Dushanba bajarilsa seriya uziladi
  const broken = computeHabitStreak(
    [
      { date: '2026-11-12', status: 'completed' },
      { date: '2026-11-16', status: 'completed' },
    ],
    monday,
    'weekdays'
  );
  assert.equal(broken.currentStreak, 1);
  assert.equal(broken.longestStreak, 1);
});

test('11. Asia/Tashkent (UTC+5) vaqt zonasi UTC kechki vaqtni keyingi kunga o‘tkazadi', () => {
  // UTC 2026-11-14 20:30 = Tashkent 2026-11-15 01:30
  const utcLate = new Date('2026-11-14T20:30:00Z');
  assert.equal(getTashkentDateISO(utcLate), '2026-11-15');
  assert.equal(getTashkentTimeHHMM(utcLate), '01:30');
});

// --- Qolgan yordamchi funksiyalar testlari ---

test('computeOverallCompletionRate ignores archived habits', () => {
  const habits = [makeHabit(1), makeHabit(2), makeHabit(3, true)];
  const checkIns = [
    makeCheckIn(1, TODAY),
    makeCheckIn(2, TODAY),
    makeCheckIn(3, TODAY),
    makeCheckIn(1, shiftDaysISO(TODAY, -1)),
  ];

  const rate = computeOverallCompletionRate(habits, checkIns, TODAY, 7);
  assert.equal(rate, 21);
});

test('buildWeeklyChartData maps 7 days in chronological order', () => {
  const habits = [makeHabit(1), makeHabit(2)];
  const checkIns = [makeCheckIn(1, TODAY)];
  const bars = buildWeeklyChartData(habits, checkIns, TODAY, 7);

  assert.equal(bars.length, 7);
  assert.equal(bars[6].date, TODAY);
  assert.equal(bars[6].completed, 1);
  assert.equal(bars[6].rate, 50);
});

test('isReminderDue checks time threshold and completion state', () => {
  assert.equal(isReminderDue('08:00', '08:30', false), true);
  assert.equal(isReminderDue('08:00', '08:00', false), true);
  assert.equal(isReminderDue('09:00', '08:30', false), false);
  assert.equal(isReminderDue('08:00', '10:00', true), false);
  assert.equal(isReminderDue('bad', '10:00', false), false);
});

test('computeAverageMood ignores null moods and rounds to 1 decimal', () => {
  const checkIns = [
    makeCheckIn(1, TODAY, 'completed', 5),
    makeCheckIn(2, TODAY, 'completed', 4),
    makeCheckIn(3, TODAY, 'skipped', null),
  ];
  assert.equal(computeAverageMood(checkIns), 4.5);
  assert.equal(computeAverageMood([]), null);
});

test('buildHabit30DayCalendar builds 30 chronological days with done state', () => {
  const checkIns = [
    makeCheckIn(1, TODAY),
    makeCheckIn(1, shiftDaysISO(TODAY, -29)),
    makeCheckIn(1, shiftDaysISO(TODAY, -30)),
  ];
  const days = buildHabit30DayCalendar(checkIns, TODAY, 30);
  assert.equal(days.length, 30);
  assert.equal(days[0].done, true);
  assert.equal(days[29].date, TODAY);
  assert.equal(days[29].isToday, true);
  assert.equal(days[29].done, true);
});

test('buildHabitWeeklyCompletion calculates per-habit 7-day completion', () => {
  const habits = [makeHabit(1), makeHabit(2)];
  const checkIns = [
    makeCheckIn(1, TODAY),
    makeCheckIn(1, shiftDaysISO(TODAY, -1)),
    makeCheckIn(2, TODAY),
  ];
  const rows = buildHabitWeeklyCompletion(habits, checkIns, TODAY);
  assert.equal(rows.length, 2);
  assert.equal(rows[0].doneDays, 2);
  assert.equal(rows[0].rate, 29);
  assert.equal(rows[1].doneDays, 1);
});

test('buildCategoryBreakdown calculates category share percentages excluding archived habits', () => {
  const habits: Habit[] = [
    { ...makeHabit(1), category: 'Sport' },
    { ...makeHabit(2), category: "Ta'lim" },
    { ...makeHabit(3, true), category: 'Ish' },
  ];
  const checkIns = [
    makeCheckIn(1, TODAY, 'completed'),
    makeCheckIn(1, shiftDaysISO(TODAY, -1), 'completed'),
    makeCheckIn(2, TODAY, 'completed'),
    makeCheckIn(3, TODAY, 'completed'),
  ];
  const breakdown = buildCategoryBreakdown(habits, checkIns);
  assert.equal(breakdown.length, 2);
  assert.equal(breakdown[0].category, 'Sport');
  assert.equal(breakdown[0].completedCount, 2);
  assert.equal(breakdown[0].sharePercent, 67);
  assert.equal(breakdown[1].category, "Ta'lim");
  assert.equal(breakdown[1].sharePercent, 33);
});

test('buildMoodTrend computes daily average moods across the requested window', () => {
  const checkIns = [
    makeCheckIn(1, TODAY, 'completed', 5),
    makeCheckIn(2, TODAY, 'completed', 3),
    makeCheckIn(1, shiftDaysISO(TODAY, -2), 'completed', 4),
  ];
  const trend = buildMoodTrend(checkIns, TODAY, 5);
  assert.equal(trend.length, 5);
  assert.equal(trend[4].date, TODAY);
  assert.equal(trend[4].avgMood, 4);
  assert.equal(trend[4].entries, 2);
  assert.equal(trend[3].avgMood, null);
  assert.equal(trend[2].avgMood, 4);
});
