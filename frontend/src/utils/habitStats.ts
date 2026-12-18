import type {
  CalendarDayCell,
  CheckIn,
  DailyBarPoint,
  Habit,
  HabitFrequency,
  HabitStreakSummary,
} from '../types/habit';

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

export function parseDateISO(iso: string): Date {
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

export function getDayOfWeekUTC(isoDate: string): number {
  return parseDateISO(isoDate).getUTCDay();
}

export function isWeekendISO(isoDate: string): boolean {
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

  // Joriy seriya (currentStreak):
  // - Bugun 'skipped' bo'lsa, seriya uziladi (0)
  // - Bugun bajarilgan bo'lsa bugundan, aks holda oldingi ish/kundan orqaga sanaladi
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

  // Eng uzun seriya (longestStreak)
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

  // Oxirgi 30 kunlik bajarilish foizi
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

export function computeOverallCompletionRate(
  habits: ReadonlyArray<Habit>,
  checkIns: ReadonlyArray<CheckIn>,
  todayISO: string,
  windowDays = 7
): number {
  const activeHabits = habits.filter((h) => !h.archived);
  if (activeHabits.length === 0 || windowDays <= 0) return 0;

  const activeIds = new Set(activeHabits.map((h) => h.id));
  const validDates = new Set<string>();
  for (let i = 0; i < windowDays; i += 1) {
    validDates.add(shiftDaysISO(todayISO, -i));
  }

  let completed = 0;
  for (const ci of checkIns) {
    if (
      ci.status === 'completed' &&
      activeIds.has(ci.habitId) &&
      validDates.has(ci.date)
    ) {
      completed += 1;
    }
  }

  const denominator = activeHabits.length * windowDays;
  return Math.min(100, Math.round((completed / denominator) * 100));
}

export function buildWeeklyChartData(
  habits: ReadonlyArray<Habit>,
  checkIns: ReadonlyArray<CheckIn>,
  todayISO: string,
  days = 7
): DailyBarPoint[] {
  const activeHabits = habits.filter((h) => !h.archived);
  const target = activeHabits.length;
  const activeIds = new Set(activeHabits.map((h) => h.id));

  const countsByDate = new Map<string, number>();
  for (const ci of checkIns) {
    if (ci.status === 'completed' && activeIds.has(ci.habitId)) {
      countsByDate.set(ci.date, (countsByDate.get(ci.date) ?? 0) + 1);
    }
  }

  const points: DailyBarPoint[] = [];
  for (let offset = days - 1; offset >= 0; offset -= 1) {
    const date = shiftDaysISO(todayISO, -offset);
    const completed = countsByDate.get(date) ?? 0;
    const rate = target > 0 ? Math.min(100, Math.round((completed / target) * 100)) : 0;
    points.push({
      date,
      label: getShortWeekdayUz(date),
      completed,
      target,
      rate,
    });
  }

  return points;
}

export function computeAverageMood(
  checkIns: ReadonlyArray<CheckIn>
): number | null {
  const moods = checkIns
    .map((c) => c.mood)
    .filter((m): m is number => typeof m === 'number' && m >= 1 && m <= 5);
  if (moods.length === 0) return null;
  const sum = moods.reduce((acc, v) => acc + v, 0);
  return Math.round((sum / moods.length) * 10) / 10;
}

// Odat tafsiloti sahifasi uchun oxirgi 30 kunlik kalendar kataklari
export function buildHabit30DayCalendar(
  checkIns: ReadonlyArray<Pick<CheckIn, 'date' | 'status'>>,
  todayISO: string,
  days = 30
): CalendarDayCell[] {
  const completedDates = new Set(
    checkIns.filter((c) => c.status === 'completed').map((c) => c.date)
  );
  const skippedDates = new Set(
    checkIns.filter((c) => c.status === 'skipped').map((c) => c.date)
  );

  const cells: CalendarDayCell[] = [];
  for (let offset = days - 1; offset >= 0; offset -= 1) {
    const date = shiftDaysISO(todayISO, -offset);
    const parsed = parseDateISO(date);
    cells.push({
      date,
      dayNumber: parsed.getUTCDate(),
      weekdayLabel: getShortWeekdayUz(date),
      done: completedDates.has(date),
      skipped: skippedDates.has(date),
      isToday: date === todayISO,
    });
  }
  return cells;
}

// Har bir odat bo'yicha oxirgi 7 kunlik bajarilish foizi va soni (Recharts uchun)
export function buildHabitWeeklyCompletion(
  habits: ReadonlyArray<Habit>,
  checkIns: ReadonlyArray<CheckIn>,
  todayISO: string
) {
  const last7Dates = new Set<string>();
  for (let i = 0; i < 7; i += 1) {
    last7Dates.add(shiftDaysISO(todayISO, -i));
  }

  return habits
    .filter((h) => !h.archived)
    .map((habit) => {
      const doneDays = checkIns.filter(
        (c) =>
          c.habitId === habit.id &&
          c.status === 'completed' &&
          last7Dates.has(c.date)
      ).length;

      const shortName =
        habit.name.length > 18 ? `${habit.name.slice(0, 17)}…` : habit.name;

      return {
        habitId: habit.id,
        name: habit.name,
        shortName,
        color: habit.color,
        doneDays,
        targetDays: 7,
        rate: Math.round((doneDays / 7) * 100),
      };
    });
}

const CATEGORY_COLORS: Record<Habit['category'], string> = {
  Salomatlik: '#059669',
  "Ta'lim": '#0284C7',
  Ish: '#4F46E5',
  Sport: '#D97706',
  Shaxsiy: '#E11D48',
};

// Kategoriya bo'yicha odatlar va bajarilgan check-in ulushi
export function buildCategoryBreakdown(
  habits: ReadonlyArray<Habit>,
  checkIns: ReadonlyArray<CheckIn>
) {
  const activeHabits = habits.filter((h) => !h.archived);
  const habitById = new Map(activeHabits.map((h) => [h.id, h]));

  const counts = new Map<
    Habit['category'],
    { habitCount: number; completedCount: number }
  >();

  for (const h of activeHabits) {
    const entry = counts.get(h.category) ?? {
      habitCount: 0,
      completedCount: 0,
    };
    entry.habitCount += 1;
    counts.set(h.category, entry);
  }

  for (const ci of checkIns) {
    if (ci.status !== 'completed') continue;
    const habit = habitById.get(ci.habitId);
    if (!habit) continue;
    const entry = counts.get(habit.category) ?? {
      habitCount: 0,
      completedCount: 0,
    };
    entry.completedCount += 1;
    counts.set(habit.category, entry);
  }

  const totalCompleted = Array.from(counts.values()).reduce(
    (sum, item) => sum + item.completedCount,
    0
  );
  const totalHabits = activeHabits.length;

  return Array.from(counts.entries())
    .map(([category, data]) => {
      const sharePercent =
        totalCompleted > 0
          ? Math.round((data.completedCount / totalCompleted) * 100)
          : totalHabits > 0
          ? Math.round((data.habitCount / totalHabits) * 100)
          : 0;
      return {
        category,
        habitCount: data.habitCount,
        completedCount: data.completedCount,
        sharePercent,
        color: CATEGORY_COLORS[category] ?? '#059669',
      };
    })
    .sort((a, b) => b.completedCount - a.completedCount || b.habitCount - a.habitCount);
}

// Oxirgi N kunlik kayfiyat (1-5) o'rtacha dinamikasi
export function buildMoodTrend(
  checkIns: ReadonlyArray<CheckIn>,
  todayISO: string,
  days = 14
) {
  const byDate = new Map<string, number[]>();
  for (const ci of checkIns) {
    if (typeof ci.mood === 'number' && ci.mood >= 1 && ci.mood <= 5) {
      const list = byDate.get(ci.date) ?? [];
      list.push(ci.mood);
      byDate.set(ci.date, list);
    }
  }

  const points: Array<{
    date: string;
    label: string;
    avgMood: number | null;
    entries: number;
  }> = [];

  for (let offset = days - 1; offset >= 0; offset -= 1) {
    const date = shiftDaysISO(todayISO, -offset);
    const moods = byDate.get(date) ?? [];
    const avgMood =
      moods.length > 0
        ? Math.round((moods.reduce((a, b) => a + b, 0) / moods.length) * 10) /
          10
        : null;

    points.push({
      date,
      label: date.slice(5), // MM-DD
      avgMood,
      entries: moods.length,
    });
  }

  return points;
}
