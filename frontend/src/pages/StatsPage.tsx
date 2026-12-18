import { useMemo } from 'react';
import { Flame, TrendingUp } from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { EmptyState } from '../components/EmptyState';
import { ErrorBanner } from '../components/ErrorBanner';
import { LoadingSkeleton } from '../components/LoadingSkeleton';
import { useStats } from '../hooks/useStats';
import { getTashkentDateISO } from '../lib/tashkentDate';
import {
  buildCategoryBreakdown,
  buildHabitWeeklyCompletion,
  buildMoodTrend,
  buildWeeklyChartData,
  computeAverageMood,
  computeOverallCompletionRate,
} from '../utils/habitStats';

export function StatsPage() {
  const { summary, habits, checkIns, loading, error, refetch } = useStats();

  const todayISO = useMemo(
    () => summary?.date ?? getTashkentDateISO(new Date()),
    [summary]
  );

  const habitWeeklyData = useMemo(
    () => buildHabitWeeklyCompletion(habits, checkIns, todayISO),
    [habits, checkIns, todayISO]
  );

  const dailyTrend = useMemo(
    () => buildWeeklyChartData(habits, checkIns, todayISO, 7),
    [habits, checkIns, todayISO]
  );

  const categoryBreakdown = useMemo(
    () => buildCategoryBreakdown(habits, checkIns),
    [habits, checkIns]
  );

  const moodTrend = useMemo(
    () => buildMoodTrend(checkIns, todayISO, 14),
    [checkIns, todayISO]
  );

  const weeklyRate = useMemo(
    () => computeOverallCompletionRate(habits, checkIns, todayISO, 7),
    [habits, checkIns, todayISO]
  );

  const averageMood = useMemo(
    () => computeAverageMood(checkIns),
    [checkIns]
  );

  const bestStreak = useMemo(
    () => habits.reduce((max, h) => Math.max(max, h.longestStreak ?? 0), 0),
    [habits]
  );

  const totalCheckIns = useMemo(
    () => checkIns.filter((c) => c.status === 'completed').length,
    [checkIns]
  );

  const skippedCount = useMemo(
    () => checkIns.filter((c) => c.status === 'skipped').length,
    [checkIns]
  );

  const hasMoodEntries = useMemo(
    () => moodTrend.some((p) => p.avgMood !== null),
    [moodTrend]
  );

  if (loading && !summary) {
    return <LoadingSkeleton rows={4} />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            Faollik va statistika
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Haftalik bajarilish dinamikasi, kategoriyalar ulushi va kayfiyat
            tahlili (Asia/Tashkent)
          </p>
        </div>

        <Link
          to="/habits"
          className="text-xs font-semibold text-[#3843FF] hover:underline whitespace-nowrap"
        >
          Odatlar ro‘yxatiga o‘tish →
        </Link>
      </div>

      {error && <ErrorBanner message={error} onRetry={() => void refetch()} />}

      {/* Routiner Summary Card */}
      <section
        aria-label="Umumiy natijalar"
        className="bg-white border border-slate-200/80 rounded-2xl p-5 sm:p-6 shadow-2xs space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span
              className="w-10 h-10 rounded-xl bg-[#EEF0FF] text-[#3843FF] flex items-center justify-center shrink-0"
              aria-hidden="true"
            >
              <TrendingUp className="w-5 h-5" />
            </span>
            <div>
              <h2 className="font-display text-base font-bold text-slate-900">
                Barcha odatlar · Umumiy natija
              </h2>
              <p className="text-xs text-slate-500">
                Bugun: {summary?.doneTodayCount ?? 0} /{' '}
                {summary?.totalHabits ?? 0} odat (
                {summary?.completionRateToday ?? 0}%)
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 bg-amber-50 border border-amber-200/80 px-3 py-1.5 rounded-xl">
            <Flame className="w-3.5 h-3.5 text-amber-500" aria-hidden="true" />
            <span className="font-mono tabular-nums">
              Eng uzun: {bestStreak} kun
            </span>
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 pt-4 border-t border-slate-100">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              7 kunlik foiz
            </p>
            <p className="font-display text-2xl font-bold font-mono tabular-nums text-emerald-600 mt-1">
              {weeklyRate}%
            </p>
          </div>

          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Bajarildi
            </p>
            <p className="font-display text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
              {totalCheckIns}
            </p>
          </div>

          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Eng uzun streak
            </p>
            <p className="font-display text-2xl font-bold font-mono tabular-nums text-[#3843FF] mt-1">
              {bestStreak} kun
            </p>
          </div>

          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              O‘rtacha kayfiyat
            </p>
            <p className="font-display text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
              {averageMood !== null ? `${averageMood} / 5` : '—'}
            </p>
          </div>

          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              O‘tkazilgan / Faol
            </p>
            <p className="font-display text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
              {skippedCount} <span className="text-sm text-slate-400">/ {habits.length}</span>
            </p>
          </div>
        </div>
      </section>

      {habits.length === 0 ? (
        <EmptyState
          title="Statistika uchun odatlar yetarli emas"
          description="Diagrammalarni ko‘rish uchun avval yangi odat qo‘shing."
          actionLabel="Yangi odat qo‘shish"
          actionTo="/habits/new"
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* 1. Smooth Royal Blue AreaChart (Routiner Activity wave) */}
          <section className="lg:col-span-7 bg-white border border-slate-200/80 rounded-2xl p-6 space-y-4 shadow-2xs">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-bold text-slate-900">
                  Oxirgi 7 kunlik dinamika
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Har kun uchun umumiy bajarilish darajasi (%)
                </p>
              </div>
              <span className="text-xs font-semibold font-mono tabular-nums text-[#3843FF] bg-[#EEF0FF] px-2.5 py-1 rounded-lg">
                Haftalik o‘rtacha: {weeklyRate}%
              </span>
            </div>

            <div className="w-full h-72 min-w-0">
              <ResponsiveContainer width="100%" height={288}>
                <AreaChart
                  data={dailyTrend}
                  margin={{ top: 10, right: 16, left: -16, bottom: 8 }}
                >
                  <defs>
                    <linearGradient id="routinerBlueFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3843FF" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#3843FF" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="#e2e8f0"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 12, fill: '#475569' }}
                    axisLine={{ stroke: '#cbd5e1' }}
                    tickLine={false}
                  />
                  <YAxis
                    domain={[0, 100]}
                    tickFormatter={(v) => `${v}%`}
                    tick={{ fontSize: 12, fill: '#64748b' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    formatter={(value) => [`${value}%`, 'Bajarilish']}
                    labelFormatter={(_label, payload) =>
                      payload?.[0]?.payload?.date ?? ''
                    }
                    contentStyle={{
                      borderRadius: '12px',
                      border: '1px solid #e2e8f0',
                      fontSize: '12px',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="rate"
                    stroke="#3843FF"
                    strokeWidth={3}
                    fillOpacity={1}
                    fill="url(#routinerBlueFill)"
                    dot={{ r: 4, fill: '#FFFFFF', stroke: '#3843FF', strokeWidth: 2.5 }}
                    activeDot={{ r: 6, fill: '#3843FF' }}
                    isAnimationActive={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* 2. Kategoriya bo'yicha ulush */}
          <section className="lg:col-span-5 bg-white border border-slate-200/80 rounded-2xl p-6 space-y-4 shadow-2xs">
            <div>
              <h2 className="font-display text-base font-bold text-slate-900">
                Kategoriya bo‘yicha ulush
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Bajarilgan check-inlarning kategoriyalar kesimidagi taqsimoti
              </p>
            </div>

            {categoryBreakdown.length === 0 ? (
              <div className="h-52 flex items-center justify-center text-sm text-slate-500 text-center px-4">
                Kategoriyalar ulushini ko‘rish uchun kamida bitta check-in bajaring.
              </div>
            ) : (
              <div className="w-full h-52 min-w-0">
                <ResponsiveContainer width="100%" height={208}>
                  <PieChart>
                    <Pie
                      data={categoryBreakdown}
                      dataKey="sharePercent"
                      nameKey="category"
                      cx="50%"
                      cy="50%"
                      innerRadius={48}
                      outerRadius={80}
                      paddingAngle={2}
                      isAnimationActive={false}
                    >
                      {categoryBreakdown.map((item) => (
                        <Cell key={item.category} fill={item.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value, _name, item) => [
                        `${value}% (${item?.payload?.completedCount ?? 0} ta check-in)`,
                        item?.payload?.category ?? '',
                      ]}
                      contentStyle={{
                        borderRadius: '12px',
                        border: '1px solid #e2e8f0',
                        fontSize: '12px',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}

            <div className="space-y-1.5 pt-1 border-t border-slate-100">
              {categoryBreakdown.map((item) => (
                <div
                  key={item.category}
                  className="flex items-center justify-between text-xs"
                >
                  <span className="inline-flex items-center gap-2 text-slate-700">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: item.color }}
                      aria-hidden="true"
                    />
                    <span>{item.category}</span>
                  </span>
                  <span className="font-mono tabular-nums text-slate-600">
                    {item.sharePercent}% · {item.completedCount} check-in
                  </span>
                </div>
              ))}
            </div>
          </section>

          {/* 3. Odatlar bo'yicha 7 kunlik ustunli diagramma */}
          <section className="lg:col-span-6 bg-white border border-slate-200/80 rounded-2xl p-6 space-y-4 shadow-2xs">
            <div>
              <h2 className="font-display text-base font-bold text-slate-900">
                Odatlar kesimidagi haftalik bajarilish
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Oxirgi 7 kun ichida har bir odat necha kun bajarilgani (0–7 kun)
              </p>
            </div>

            <div className="w-full h-64 min-w-0">
              <ResponsiveContainer width="100%" height={256}>
                <BarChart
                  data={habitWeeklyData}
                  margin={{ top: 10, right: 16, left: -12, bottom: 8 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="#e2e8f0"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="shortName"
                    tick={{ fontSize: 12, fill: '#475569' }}
                    axisLine={{ stroke: '#cbd5e1' }}
                    tickLine={false}
                  />
                  <YAxis
                    domain={[0, 7]}
                    allowDecimals={false}
                    tick={{ fontSize: 12, fill: '#64748b' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    formatter={(value) => [`${value} / 7 kun`, 'Bajarildi']}
                    labelFormatter={(_label, payload) =>
                      payload?.[0]?.payload?.name ?? ''
                    }
                    contentStyle={{
                      borderRadius: '12px',
                      border: '1px solid #e2e8f0',
                      fontSize: '12px',
                    }}
                  />
                  <Bar
                    dataKey="doneDays"
                    radius={[8, 8, 0, 0]}
                    maxBarSize={48}
                    isAnimationActive={false}
                  >
                    {habitWeeklyData.map((entry) => (
                      <Cell key={entry.habitId} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* 4. Kayfiyat dinamikasi (14 kun) */}
          <section className="lg:col-span-6 bg-white border border-slate-200/80 rounded-2xl p-6 space-y-4 shadow-2xs">
            <div>
              <h2 className="font-display text-base font-bold text-slate-900">
                Kayfiyat dinamikasi (1–5)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Oxirgi 14 kun ichida check-inlar bilan qayd etilgan o‘rtacha kayfiyat
              </p>
            </div>

            {!hasMoodEntries ? (
              <div className="h-64 flex items-center justify-center text-sm text-slate-500 text-center px-4">
                Kayfiyat dinamikasini ko‘rish uchun Bugun sahifasida check-in
                vaqtida kayfiyat (1–5 emoji) belgilang.
              </div>
            ) : (
              <div className="w-full h-64 min-w-0">
                <ResponsiveContainer width="100%" height={256}>
                  <LineChart
                    data={moodTrend}
                    margin={{ top: 10, right: 16, left: -16, bottom: 8 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="#e2e8f0"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="label"
                      tick={{ fontSize: 11, fill: '#475569' }}
                      axisLine={{ stroke: '#cbd5e1' }}
                      tickLine={false}
                    />
                    <YAxis
                      domain={[1, 5]}
                      ticks={[1, 2, 3, 4, 5]}
                      tick={{ fontSize: 12, fill: '#64748b' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      formatter={(value) =>
                        value !== null ? [`${value} / 5`, 'Kayfiyat'] : ['—', 'Kayfiyat']
                      }
                      labelFormatter={(_label, payload) =>
                        payload?.[0]?.payload?.date ?? ''
                      }
                      contentStyle={{
                        borderRadius: '12px',
                        border: '1px solid #e2e8f0',
                        fontSize: '12px',
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="avgMood"
                      stroke="#3843FF"
                      strokeWidth={2.5}
                      dot={{ r: 4, fill: '#3843FF' }}
                      connectNulls
                      isAnimationActive={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </section>
        </div>
      )}

      {/* Odatlar bo'yicha batafsil jadval */}
      {habits.length > 0 && (
        <section className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden shadow-2xs">
          <div className="px-6 py-4 border-b border-slate-100">
            <h2 className="font-display text-base font-bold text-slate-900">
              Odatlar kesimidagi natijalar
            </h2>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#F6F9FF] text-xs text-slate-500 border-b border-slate-200/80">
                <tr>
                  <th className="py-3 px-6 font-medium">Odat nomi</th>
                  <th className="py-3 px-4 font-medium">Kategoriya</th>
                  <th className="py-3 px-4 font-medium">Joriy streak</th>
                  <th className="py-3 px-4 font-medium">Eng uzun</th>
                  <th className="py-3 px-6 font-medium text-right">
                    Haftalik (7 kun)
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {habitWeeklyData.map((row) => {
                  const habit = habits.find((h) => h.id === row.habitId);
                  return (
                    <tr key={row.habitId} className="hover:bg-slate-50/70">
                      <td className="py-3 px-6 font-semibold text-slate-900 max-w-xs break-words">
                        <Link
                          to={`/habits/${row.habitId}`}
                          className="hover:text-[#3843FF] hover:underline"
                        >
                          {row.name}
                        </Link>
                      </td>
                      <td className="py-3 px-4 text-slate-600">
                        {habit?.category ?? '—'}
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums text-emerald-600 font-semibold">
                        🔥 {habit?.currentStreak ?? 0} kun
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums text-slate-600">
                        {habit?.longestStreak ?? 0} kun
                      </td>
                      <td className="py-3 px-6 font-mono tabular-nums text-right text-slate-900 font-semibold">
                        {row.doneDays} / 7 ({row.rate}%)
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
