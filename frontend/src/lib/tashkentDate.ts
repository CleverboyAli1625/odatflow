import { getTashkentDateISO, getTashkentTimeHHMM, parseDateISO, shiftDaysISO } from '../utils/habitStats';

export { getTashkentDateISO, getTashkentTimeHHMM, shiftDaysISO };

const UZ_MONTHS = [
  'yanvar',
  'fevral',
  'mart',
  'aprel',
  'may',
  'iyun',
  'iyul',
  'avgust',
  'sentabr',
  'oktabr',
  'noyabr',
  'dekabr',
];

const UZ_WEEKDAYS_FULL = [
  'Yakshanba',
  'Dushanba',
  'Seshanba',
  'Chorshanba',
  'Payshanba',
  'Juma',
  'Shanba',
];

export function formatTashkentDateUz(isoDate: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return isoDate;
  const dt = parseDateISO(isoDate);
  const day = dt.getUTCDate();
  const month = UZ_MONTHS[dt.getUTCMonth()] ?? '';
  const year = dt.getUTCFullYear();
  const weekday = UZ_WEEKDAYS_FULL[dt.getUTCDay()] ?? '';
  return `${day}-${month}, ${year} (${weekday})`;
}

// SQLite datetime('now') UTC satrini Asia/Tashkent vaqtiga o'girib ko'rsatish
export function formatTimestampTashkentUz(rawTimestamp: string): string {
  if (!rawTimestamp) return '';
  const normalized = rawTimestamp.includes('T')
    ? rawTimestamp
    : `${rawTimestamp.replace(' ', 'T')}Z`;
  const parsed = new Date(normalized);
  if (Number.isNaN(parsed.getTime())) return rawTimestamp;
  const dateISO = getTashkentDateISO(parsed);
  const timeHHMM = getTashkentTimeHHMM(parsed);
  return `${dateISO} · ${timeHHMM} (Toshkent)`;
}
