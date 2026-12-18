import type {
  CheckIn,
  HabitFrequency,
  HabitStreakSummary,
} from '../types/habit.ts';

const TASHKENT_TIMEZONE = 'Asia/Tashkent';

// Sana YYYY-MM-DD formatida va haqiqiy kalendar sanasi ekanligini tekshirish
export function isValidISODate(iso: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
  const [y, m, d] = iso.split('-').map(Number);
  if (m < 1 || m > 12 || d < 1 || d > 31) return false;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

// Asia/Tashkent (UTC+5) bo'yicha YYYY-MM-DD sana olish
export function getTashkentDateISO(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: TASHKENT_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);

  const year = parts.find((p) => p.type === 'year')?.value;
  const month = parts.find((p) => p.type === 'month')?.value;
  const day = parts.find((p) => p.type === 'day')?.value;
  if (year && month && day) {
    return `${year}-${month}-${day}`;
  }
  const tashkentMs = now.getTime() + 5 * 60 * 60 * 1000;
  return new Date(tashkentMs).toISOString().slice(0, 10);
}

// Asia/Tashkent (UTC+5) bo'yicha HH:MM vaqtni olish
export function getTashkentTimeHHMM(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: TASHKENT_TIMEZONE,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(now);

  const hour = parts.find((p) => p.type === 'hour')?.value ?? '00';
  const minute = parts.find((p) => p.type === 'minute')?.value ?? '00';
  return `${hour === '24' ? '00' : hour}:${minute}`;
}

function parseDateISO(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, (m || 1) - 1, d || 1));
}

export function shiftDaysISO(isoDate: string, deltaDays: number): string {
  const date = parseDateISO(isoDate);
  date.setUTCDate(date.getUTCDate() + deltaDays);
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getDayOfWeekUTC(isoDate: string): number {
  return parseDateISO(isoDate).getUTCDay();
}

function isWeekendISO(isoDate: string): boolean {
  const day = getDayOfWeekUTC(isoDate);
  return day === 0 || day === 6;
}

export function getShortWeekdayUz(isoDate: string): string {
  const dayIdx = getDayOfWeekUTC(isoDate);
  const labels = ['Yak', 'Du', 'Se', 'Chor', 'Pay', 'Jum', 'Shan'];
  return labels[dayIdx] ?? '';
}

function isScheduledDay(isoDate: string, frequency: HabitFrequency): boolean {
  if (frequency === 'weekdays') {
    return !isWeekendISO(isoDate);
  }
  return true;
}

function stepBackScheduledDay(
  isoDate: string,
  frequency: HabitFrequency
): string {
  let cursor = shiftDaysISO(isoDate, -1);
  if (frequency === 'weekdays') {
    while (isWeekendISO(cursor)) {
      cursor = shiftDaysISO(cursor, -1);
    }
  }
  return cursor;
}

function areConsecutiveScheduledDays(
  prevISO: string,
  nextISO: string,
  frequency: HabitFrequency,
  skippedDates: Set<string>
): boolean {
  let cursor = shiftDaysISO(prevISO, 1);
  while (cursor < nextISO) {
    if (isScheduledDay(cursor, frequency) || skippedDates.has(cursor)) {
      return false;
    }
    cursor = shiftDaysISO(cursor, 1);
  }
  return cursor === nextISO;
}

export function computeHabitStreak(
  checkIns: ReadonlyArray<Pick<CheckIn, 'date' | 'status'>>,
  todayISO: string,
  frequency: HabitFrequency = 'daily'
): HabitStreakSummary {
  const completedDates = new Set<string>();
  const skippedDates = new Set<string>();

  for (const item of checkIns) {
    if (!isValidISODate(item.date)) continue;
    if (item.status === 'skipped') {
      skippedDates.add(item.date);
    } else if (item.status === 'completed') {
      completedDates.add(item.date);
    }
  }

  // Shanba-yakshanba weekdays rejasida hisobga olinmaydi
  const relevantCompleted = Array.from(completedDates)
    .filter((d) => isScheduledDay(d, frequency))
    .sort();

  const totalCompleted = relevantCompleted.length;

  let currentStreak = 0;
  if (!skippedDates.has(todayISO)) {
    let cursor: string;
    if (isScheduledDay(todayISO, frequency) && completedDates.has(todayISO)) {
      cursor = todayISO;
    } else {
      cursor = stepBackScheduledDay(todayISO, frequency);
    }

    while (true) {
      if (!isScheduledDay(cursor, frequency)) {
        cursor = shiftDaysISO(cursor, -1);
        continue;
      }
      if (skippedDates.has(cursor) || !completedDates.has(cursor)) {
        break;
      }
      currentStreak += 1;
      cursor = shiftDaysISO(cursor, -1);
    }
  }

  let longestStreak = 0;
  let run = 0;
  let prevDate: string | null = null;

  for (const d of relevantCompleted) {
    if (
      prevDate &&
      areConsecutiveScheduledDays(prevDate, d, frequency, skippedDates)
    ) {
      run += 1;
    } else {
      run = 1;
    }
    if (run > longestStreak) {
      longestStreak = run;
    }
    prevDate = d;
  }

  let scheduledLast30 = 0;
  let completedLast30 = 0;
  for (let offset = 0; offset < 30; offset += 1) {
    const d = shiftDaysISO(todayISO, -offset);
    if (!isScheduledDay(d, frequency)) continue;
    scheduledLast30 += 1;
    if (completedDates.has(d)) {
      completedLast30 += 1;
    }
  }
  const completionRate30d =
    scheduledLast30 > 0
      ? Math.round((completedLast30 / scheduledLast30) * 100)
      : 0;

  return {
    currentStreak,
    longestStreak,
    totalCompleted,
    completionRate30d,
  };
}

export function isReminderDue(
  scheduledHHMM: string,
  currentHHMM: string,
  alreadyCompletedToday: boolean
): boolean {
  if (alreadyCompletedToday) return false;
  if (!/^\d{2}:\d{2}$/.test(scheduledHHMM) || !/^\d{2}:\d{2}$/.test(currentHHMM)) {
    return false;
  }
  return currentHHMM >= scheduledHHMM;
}
