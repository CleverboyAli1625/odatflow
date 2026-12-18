import { useMemo, useState } from 'react';
import { Award } from 'lucide-react';
import { Link } from 'react-router-dom';
import { EmptyState } from '../components/EmptyState';
import { ErrorBanner } from '../components/ErrorBanner';
import { LoadingSkeleton } from '../components/LoadingSkeleton';
import { TodayHabitCard } from '../components/TodayHabitCard';
import { TodayProgressBanner } from '../components/TodayProgressBanner';
import { useAuth } from '../hooks/useAuth';
import { useHabitsQuery, useTodayCheckInMutation } from '../hooks/useHabits';
import { trackEvent } from '../lib/analytics';
import { getTashkentDateISO } from '../lib/tashkentDate';

export function HomePage() {
  const { user } = useAuth();
  const { data: habits = [], isLoading, error, refetch } = useHabitsQuery(false);
  const checkInMutation = useTodayCheckInMutation();
  const [actionError, setActionError] = useState<string | null>(null);

  const todayISO = getTashkentDateISO(new Date());

  const doneCount = useMemo(
    () => habits.filter((h) => h.doneToday).length,
    [habits]
  );
  const skippedCount = useMemo(
    () => habits.filter((h) => h.todayStatus === 'skipped').length,
    [habits]
  );

  if (isLoading) {
    return <LoadingSkeleton rows={3} />;
  }

  const errorMessage =
    actionError || (error instanceof Error ? error.message : null);

  const allCompleted = habits.length > 0 && doneCount === habits.length;

  return (
    <div className="space-y-6">
      <TodayProgressBanner
        userName={user?.name}
        todayISO={todayISO}
        doneCount={doneCount}
        totalCount={habits.length}
        skippedCount={skippedCount}
      />

      {allCompleted && (
        <section
          aria-label="Kunlik g‘alaba"
          className="rounded-2xl p-5 text-slate-900 flex flex-wrap items-center justify-between gap-4 border border-amber-300/70"
          style={{
            background: 'linear-gradient(135deg, #FFE07D 0%, #FFCA42 100%)',
          }}
        >
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-white/85 text-amber-600 flex items-center justify-center shrink-0">
              <Award className="w-6 h-6" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-slate-900">
                Tabriklaymiz! Bugungi barcha odatlar bajarildi
              </h2>
              <p className="text-xs sm:text-sm text-slate-800">
                Intizomingizni saqlang — statistika bo‘limida natijangizni ko‘ring.
              </p>
            </div>
          </div>

          <Link
            to="/stats"
            className="px-4 py-2 rounded-xl bg-white text-slate-900 text-xs sm:text-sm font-semibold hover:bg-slate-50 transition-colors whitespace-nowrap"
          >
            Statistikani ko‘rish
          </Link>
        </section>
      )}

      {errorMessage && (
        <ErrorBanner
          message={errorMessage}
          onRetry={() => {
            setActionError(null);
            void refetch();
          }}
        />
      )}

      {habits.length === 0 ? (
        <EmptyState
          title="Bugun uchun faol odatlar yo‘q"
          description="Kunlik progressni kuzatish uchun birinchi odatingizni yarating yoki arxivlangan odatlarni tiklang."
          actionLabel="Yangi odat qo‘shish"
          actionTo="/habits/new"
        />
      ) : (
        <section aria-label="Bugungi odatlar ro‘yxati" className="space-y-3.5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base sm:text-lg font-semibold text-slate-900">
              Bugungi odatlar
            </h2>
            <Link
              to="/habits"
              className="text-xs font-semibold text-[#3843FF] hover:underline uppercase tracking-wide"
            >
              Barchasi
            </Link>
          </div>

          {habits.map((habit) => (
            <TodayHabitCard
              key={habit.id}
              habit={habit}
              busy={
                checkInMutation.isPending &&
                checkInMutation.variables?.habit.id === habit.id
              }
              onAction={async (payload) => {
                setActionError(null);
                try {
                  await checkInMutation.mutateAsync(payload);
                  trackEvent('habit_checkin', {
                    habit_id: habit.id,
                    action: payload.action,
                    category: habit.category,
                  });
                } catch (err) {
                  setActionError(
                    err instanceof Error
                      ? err.message
                      : 'Check-in saqlashda xatolik yuz berdi'
                  );
                }
              }}
            />
          ))}
        </section>
      )}
    </div>
  );
}
