import { useMemo, useState } from 'react';
import { ArrowLeft, Edit3, Trash2 } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Calendar30Days } from '../components/Calendar30Days';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { EmptyState } from '../components/EmptyState';
import { ErrorBanner } from '../components/ErrorBanner';
import { LoadingSkeleton } from '../components/LoadingSkeleton';
import { MOOD_OPTIONS } from '../components/TodayHabitCard';
import {
  useDeleteHabitMutation,
  useHabitDetailQuery,
} from '../hooks/useHabits';
import { formatTashkentDateUz, getTashkentDateISO } from '../lib/tashkentDate';
import { buildHabit30DayCalendar, computeHabitStreak } from '../utils/habitStats';

const FREQUENCY_LABEL: Record<string, string> = {
  daily: 'Har kuni',
  weekdays: 'Ish kunlari',
  weekly: 'Haftalik',
};

export function HabitDetailPage() {
  const { id } = useParams<{ id: string }>();
  const habitId = Number(id);
  const navigate = useNavigate();

  const isValidId = Number.isInteger(habitId) && habitId > 0;
  const deleteMutation = useDeleteHabitMutation();
  const { data, isLoading, error, refetch } = useHabitDetailQuery(
    habitId,
    !deleteMutation.isSuccess
  );
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const todayISO = getTashkentDateISO(new Date());

  const calendarDays = useMemo(() => {
    if (!data?.habit) return [];
    return buildHabit30DayCalendar(data.habit.checkIns, todayISO, 30);
  }, [data?.habit, todayISO]);

  const completionRate = useMemo(() => {
    if (data?.stats?.completionRate30d !== undefined) {
      return data.stats.completionRate30d;
    }
    if (!data?.habit) return 0;
    return computeHabitStreak(
      data.habit.checkIns,
      todayISO,
      data.habit.frequency
    ).completionRate30d;
  }, [data, todayISO]);

  if (!isValidId) {
    return (
      <div className="space-y-4">
        <ErrorBanner message="Yaroqsiz odat identifikatori ko‘rsatilgan" />
        <Link
          to="/habits"
          className="inline-flex items-center gap-1.5 text-sm text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Odatlar ro‘yxatiga qaytish</span>
        </Link>
      </div>
    );
  }

  if (isLoading) {
    return <LoadingSkeleton rows={3} />;
  }

  if (error || !data?.habit) {
    return (
      <div className="space-y-4">
        <ErrorBanner
          message={
            error instanceof Error
              ? error.message
              : 'Odat tafsilotini yuklab bo‘lmadi'
          }
          onRetry={() => void refetch()}
        />
        <Link
          to="/habits"
          className="inline-flex items-center gap-1.5 text-sm text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Odatlar ro‘yxatiga qaytish</span>
        </Link>
      </div>
    );
  }

  const { habit, stats } = data;

  const handleDelete = async () => {
    setDeleteError(null);
    try {
      await deleteMutation.mutateAsync(habit.id);
      navigate('/habits', { replace: true });
    } catch (err) {
      setDeleteError(
        err instanceof Error ? err.message : 'O‘chirishda xatolik yuz berdi'
      );
      setConfirmOpen(false);
    }
  };

  const getMoodEmoji = (mood: number | null) => {
    if (!mood) return '—';
    const found = MOOD_OPTIONS.find((m) => m.value === mood);
    return found ? `${found.emoji} ${mood}/5` : `${mood}/5`;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2 min-w-0 flex-1">
          <Link
            to="/habits"
            className="inline-flex items-center gap-1.5 text-sm text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Odatlar ro‘yxatiga qaytish</span>
          </Link>

          <div className="flex items-start gap-3 min-w-0">
            <span
              className="w-5 h-5 rounded-full shrink-0 mt-1.5 border-2 bg-white flex items-center justify-center"
              style={{ borderColor: habit.color }}
              aria-hidden="true"
            >
              <span
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: habit.color }}
              />
            </span>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 min-w-0 break-words">
              {habit.name}
            </h1>
          </div>

          {habit.description && (
            <p className="text-sm text-slate-600 max-w-2xl break-words">
              {habit.description}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span>{habit.category}</span>
            <span aria-hidden="true">·</span>
            <span>{FREQUENCY_LABEL[habit.frequency] ?? habit.frequency}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              Haftada {habit.targetPerWeek} kun
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              Eslatma: {habit.reminderTime}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <Link
            to={`/habits/${habit.id}/edit`}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
          >
            <Edit3 className="w-4 h-4" aria-hidden="true" />
            <span>Tahrirlash</span>
          </Link>

          <button
            type="button"
            onClick={() => setConfirmOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-red-200 bg-white text-sm font-medium text-red-600 hover:bg-red-50 cursor-pointer whitespace-nowrap"
          >
            <Trash2 className="w-4 h-4" aria-hidden="true" />
            <span>O‘chirish</span>
          </button>
        </div>
      </div>

      {deleteError && <ErrorBanner message={deleteError} />}

      {/* 4 ta asosiy metrika */}
      <section
        aria-label="Odat ko‘rsatkichlari"
        className="grid grid-cols-2 lg:grid-cols-4 gap-4"
      >
        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs">
          <p className="text-xs font-medium text-slate-500">Joriy streak</p>
          <p className="font-display text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
            🔥 {stats.currentStreak} kun
          </p>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs">
          <p className="text-xs font-medium text-slate-500">Eng uzun streak</p>
          <p className="font-display text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
            {stats.longestStreak} kun
          </p>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs">
          <p className="text-xs font-medium text-slate-500">
            30 kunlik bajarilish foizi
          </p>
          <p className="font-display text-2xl font-bold font-mono tabular-nums text-[#3843FF] mt-1">
            {completionRate}%
          </p>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs">
          <p className="text-xs font-medium text-slate-500">Jami bajarilgan</p>
          <p className="font-display text-2xl font-bold font-mono tabular-nums text-emerald-600 mt-1">
            {stats.totalCheckIns} marta
          </p>
        </div>
      </section>

      <Calendar30Days days={calendarDays} color={habit.color} />

      {/* Check-in tarixi */}
      {habit.checkIns.length === 0 ? (
        <EmptyState
          title="Check-in tarixi hozircha bo‘sh"
          description="Ushbu odat bo‘yicha birinchi check-in ni Bugun sahifasida belgilang."
          actionLabel="Bugun sahifasiga o‘tish"
          actionTo="/"
        />
      ) : (
        <section className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden shadow-2xs">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-bold text-slate-900">
              Check-in tarixi
            </h2>
            <span className="text-xs font-mono tabular-nums text-slate-500">
              {habit.checkIns.length} ta yozuv
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#F6F9FF] text-xs text-slate-500 border-b border-slate-200/80">
                <tr>
                  <th className="py-3 px-6 font-medium">Sana (Toshkent)</th>
                  <th className="py-3 px-4 font-medium">Holat</th>
                  <th className="py-3 px-4 font-medium">Kayfiyat</th>
                  <th className="py-3 px-6 font-medium">Izoh</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {habit.checkIns.map((ci) => (
                  <tr key={ci.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-6 font-mono tabular-nums text-slate-900 whitespace-nowrap">
                      {formatTashkentDateUz(ci.date)}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`text-xs font-semibold ${
                          ci.status === 'completed'
                            ? 'text-emerald-600'
                            : 'text-amber-600'
                        }`}
                      >
                        {ci.status === 'completed' ? 'Bajarilgan' : 'O‘tkazilgan'}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-slate-700 whitespace-nowrap">
                      {getMoodEmoji(ci.mood)}
                    </td>
                    <td className="py-3 px-6 text-slate-600 max-w-md break-words">
                      {ci.note || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <ConfirmDialog
        open={confirmOpen}
        title="Odatni o‘chirishni tasdiqlaysizmi?"
        description={`«${habit.name}» va unga bog‘liq barcha check-in yozuvlari butunlay o‘chiriladi.`}
        busy={deleteMutation.isPending}
        onConfirm={() => void handleDelete()}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}
