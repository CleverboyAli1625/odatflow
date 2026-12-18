import { useMemo } from 'react';
import { Calendar } from 'lucide-react';
import { formatTashkentDateUz, shiftDaysISO } from '../lib/tashkentDate';
import { getShortWeekdayUz, parseDateISO } from '../utils/habitStats';

interface TodayProgressBannerProps {
  userName?: string;
  todayISO: string;
  doneCount: number;
  totalCount: number;
  skippedCount?: number;
}

export function TodayProgressBanner({
  userName,
  todayISO,
  doneCount,
  totalCount,
  skippedCount = 0,
}: TodayProgressBannerProps) {
  const rate =
    totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;

  const weekStrip = useMemo(() => {
    return Array.from({ length: 7 }).map((_, idx) => {
      const iso = shiftDaysISO(todayISO, idx - 3);
      const dt = parseDateISO(iso);
      return {
        iso,
        dayNum: dt.getUTCDate(),
        weekday: getShortWeekdayUz(iso),
        isToday: iso === todayISO,
      };
    });
  }, [todayISO]);

  const firstName = userName?.trim().split(/\s+/)[0] || 'Do‘st';

  const heroTitle =
    totalCount === 0
      ? 'Bugungi maqsadlarni boshlang!'
      : rate === 100
      ? 'Kunlik maqsadlaringiz to‘liq bajarildi! 🎉'
      : rate >= 50
      ? 'Kunlik maqsadingiz deyarli bajarildi! 🔥'
      : 'Bugungi odatlarni davom ettiramiz!';

  // SVG progress ring math
  const radius = 22;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (rate / 100) * circumference;

  return (
    <div className="space-y-5">
      {/* Salomlashuv qatori */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 text-balance">
            Salom, {firstName} 👋
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Keling, bugungi odatlarni birga mustahkamlaymiz!
          </p>
        </div>

        <div className="hidden sm:flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-slate-200/80 text-xs font-mono tabular-nums text-slate-600">
          <Calendar className="w-3.5 h-3.5 text-[#3843FF]" aria-hidden="true" />
          <span>{formatTashkentDateUz(todayISO)}</span>
        </div>
      </div>

      {/* 7 kunlik gorizontal kalendar chizig'i (Asia/Tashkent) */}
      <div
        aria-label="Hafta kunlari"
        className="grid grid-cols-7 gap-2"
      >
        {weekStrip.map((day) => (
          <div
            key={day.iso}
            className={`rounded-2xl py-2.5 px-1 text-center border transition-colors ${
              day.isToday
                ? 'bg-white border-[#3843FF] ring-2 ring-[#3843FF]/15 text-[#3843FF]'
                : 'bg-white border-slate-200/80 text-slate-700'
            }`}
          >
            <p className="font-display text-base sm:text-lg font-bold font-mono tabular-nums leading-tight">
              {day.dayNum}
            </p>
            <p
              className={`text-[10px] sm:text-xs font-medium mt-0.5 uppercase tracking-wide ${
                day.isToday ? 'text-[#3843FF]' : 'text-slate-400'
              }`}
            >
              {day.weekday}
            </p>
          </div>
        ))}
      </div>

      {/* Routiner Royal Blue Progress Hero Banner */}
      <section
        aria-label="Bugungi bajarilish jarayoni"
        className="rounded-2xl p-5 sm:p-6 text-white shadow-sm shadow-[#3843FF]/15"
        style={{
          background: 'linear-gradient(135deg, #3843FF 0%, #5865FF 100%)',
        }}
      >
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <div className="relative w-14 h-14 shrink-0 flex items-center justify-center">
              <svg
                className="w-14 h-14 -rotate-90"
                viewBox="0 0 52 52"
                aria-hidden="true"
              >
                <circle
                  cx="26"
                  cy="26"
                  r={radius}
                  fill="none"
                  stroke="rgba(255,255,255,0.22)"
                  strokeWidth="4"
                />
                <circle
                  cx="26"
                  cy="26"
                  r={radius}
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth="4"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  className="transition-all duration-300"
                />
              </svg>
              <span className="absolute text-xs font-mono tabular-nums font-bold text-white">
                {rate}%
              </span>
            </div>

            <div className="min-w-0">
              <h2 className="font-display text-base sm:text-lg font-bold text-white text-balance">
                {heroTitle}
              </h2>
              <p className="text-xs sm:text-sm text-white/85 mt-0.5 font-mono tabular-nums">
                {doneCount} / {totalCount} bajarildi
                {skippedCount > 0 ? ` · ${skippedCount} o‘tkazildi` : ''}
              </p>
            </div>
          </div>

          <div
            role="progressbar"
            aria-label="Bugungi odatlar bajarilish foizi"
            aria-valuenow={rate}
            aria-valuemin={0}
            aria-valuemax={100}
            className="hidden sm:flex flex-col items-end gap-1.5 shrink-0"
          >
            <span className="font-display text-2xl font-bold font-mono tabular-nums">
              {doneCount} / {totalCount}
            </span>
            <div className="w-36 h-2 rounded-full bg-white/25 overflow-hidden">
              <div
                className="h-full bg-white rounded-full transition-all duration-300"
                style={{ width: `${rate}%` }}
              />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
