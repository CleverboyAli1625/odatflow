import type { CalendarDayCell } from '../types/habit';

interface Calendar30DaysProps {
  days: CalendarDayCell[];
  color: string;
}

export function Calendar30Days({ days, color }: Calendar30DaysProps) {
  return (
    <section className="bg-white border border-slate-200/80 rounded-2xl p-6 space-y-4 shadow-2xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-base font-bold text-slate-900">
            Oxirgi 30 kunlik kalendar
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Asia/Tashkent vaqti bo‘yicha kunlik bajarilish tarixi
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1.5">
            <span
              className="w-3 h-3 rounded-sm border border-slate-200 bg-slate-100"
              aria-hidden="true"
            />
            Bajarilmagan
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="w-3 h-3 rounded-sm border border-amber-300 bg-amber-100"
              aria-hidden="true"
            />
            O‘tkazilgan
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="w-3 h-3 rounded-sm"
              style={{ backgroundColor: color }}
              aria-hidden="true"
            />
            Bajarilgan
          </span>
        </div>
      </div>

      <div
        role="grid"
        aria-label="Oxirgi 30 kunlik bajarilish kalendari"
        className="grid grid-cols-5 sm:grid-cols-6 md:grid-cols-10 gap-2"
      >
        {days.map((day) => {
          const stateLabel = day.done
            ? 'Bajarilgan'
            : day.skipped
            ? 'O‘tkazilgan'
            : 'Bajarilmagan';

          return (
            <div
              key={day.date}
              title={`${day.date} (${day.weekdayLabel}) — ${stateLabel}`}
              aria-label={`${day.date} — ${stateLabel}`}
              className={`rounded-xl px-2 py-2.5 flex flex-col items-center justify-center border text-center transition-colors ${
                day.isToday ? 'ring-2 ring-[#3843FF] ring-offset-1' : ''
              } ${
                day.done
                  ? 'border-transparent text-white'
                  : day.skipped
                  ? 'bg-amber-50 border-amber-200 text-amber-900'
                  : 'bg-slate-50 border-slate-200 text-slate-600'
              }`}
              style={day.done ? { backgroundColor: color } : undefined}
            >
              <span
                className={`text-[10px] leading-tight ${
                  day.done
                    ? 'text-white/85'
                    : day.skipped
                    ? 'text-amber-700'
                    : 'text-slate-400'
                }`}
              >
                {day.weekdayLabel}
              </span>
              <span className="text-sm font-semibold font-mono tabular-nums mt-0.5">
                {String(day.dayNumber).padStart(2, '0')}
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
}
