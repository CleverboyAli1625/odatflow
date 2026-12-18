import type { CheckIn } from '../types/habit';

// Toshkent vaqti (Asia/Tashkent, UTC+5) bo'yicha YYYY-MM-DD sana
export function getTashkentDateISO(date: Date = new Date()): string {
  const shifted = new Date(date.getTime() + 5 * 60 * 60 * 1000);
  const y = shifted.getUTCFullYear();
  const m = String(shifted.getUTCMonth() + 1).padStart(2, '0');
  const d = String(shifted.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysISO(isoDate: string, deltaDays: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const utc = Date.UTC(y, m - 1, d) + deltaDays * 24 * 60 * 60 * 1000;
  const shifted = new Date(utc);
  const yy = shifted.getUTCFullYear();
  const mm = String(shifted.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(shifted.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export interface CalendarDayItem {
  date: string;
  dayNumber: string;
  status: 'completed' | 'skipped' | 'none';
}

export function build30DayCalendar(
  checkIns: CheckIn[],
  todayISO: string = getTashkentDateISO(),
  days = 30
): CalendarDayItem[] {
  const byDate = new Map<string, CheckIn>();
  for (const c of checkIns) {
    byDate.set(c.date, c);
  }

  const list: CalendarDayItem[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const date = addDaysISO(todayISO, -i);
    const entry = byDate.get(date);
    list.push({
      date,
      dayNumber: date.slice(8, 10),
      status: entry ? entry.status : 'none',
    });
  }
  return list;
}
