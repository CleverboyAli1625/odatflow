import { useMemo, useState } from 'react';
import {
  Archive,
  ArchiveRestore,
  BookOpen,
  Droplets,
  Edit3,
  Footprints,
  Plus,
  Search,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { EmptyState } from '../components/EmptyState';
import { ErrorBanner } from '../components/ErrorBanner';
import { LoadingSkeleton } from '../components/LoadingSkeleton';
import { useHabitsQuery, useUpdateHabitMutation } from '../hooks/useHabits';
import type { HabitCategory } from '../types/habit';

const CATEGORY_FILTERS: Array<'Barchasi' | HabitCategory> = [
  'Barchasi',
  'Salomatlik',
  "Ta'lim",
  'Ish',
  'Sport',
  'Shaxsiy',
];

const FREQUENCY_LABEL: Record<string, string> = {
  daily: 'Har kuni',
  weekdays: 'Ish kunlari (Du–Ju)',
  weekly: 'Haftalik',
};

const POPULAR_TEMPLATES = [
  {
    name: 'Tonggi yurish',
    subtitle: '30 daqiqa · Sport',
    category: 'Sport' as HabitCategory,
    color: '#3843FF',
    bgClass: 'bg-[#FFF1EC] border-[#FFD9CC]',
    iconBgClass: 'bg-white text-orange-600',
    Icon: Footprints,
  },
  {
    name: 'Suv ichish',
    subtitle: '2 litr · Salomatlik',
    category: 'Salomatlik' as HabitCategory,
    color: '#0284C7',
    bgClass: 'bg-[#EEF0FF] border-[#D8DEFF]',
    iconBgClass: 'bg-white text-[#3843FF]',
    Icon: Droplets,
  },
  {
    name: '30 bet kitob o‘qish',
    subtitle: 'Har kuni · Ta’lim',
    category: "Ta'lim" as HabitCategory,
    color: '#059669',
    bgClass: 'bg-[#ECFDF3] border-[#CBEFD8]',
    iconBgClass: 'bg-white text-emerald-600',
    Icon: BookOpen,
  },
];

export function HabitsPage() {
  const { data: habits = [], isLoading, error, refetch } = useHabitsQuery(true);
  const updateHabitMutation = useUpdateHabitMutation();

  const [selectedCategory, setSelectedCategory] = useState<
    'Barchasi' | HabitCategory
  >('Barchasi');
  const [showArchived, setShowArchived] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);

  const filteredHabits = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return habits.filter((h) => {
      if (!showArchived && h.archived) return false;
      if (showArchived && !h.archived) return false;
      if (selectedCategory !== 'Barchasi' && h.category !== selectedCategory) {
        return false;
      }
      if (q && !h.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [habits, showArchived, selectedCategory, searchQuery]);

  const activeCount = useMemo(
    () => habits.filter((h) => !h.archived).length,
    [habits]
  );
  const archivedCount = useMemo(
    () => habits.filter((h) => h.archived).length,
    [habits]
  );

  if (isLoading) {
    return <LoadingSkeleton rows={4} />;
  }

  const handleToggleArchive = async (id: number, currentArchived: boolean) => {
    setActionError(null);
    try {
      await updateHabitMutation.mutateAsync({
        id,
        body: { archived: !currentArchived },
      });
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : 'Arxiv holatini o‘zgartirishda xatolik yuz berdi'
      );
    }
  };

  const errMsg = actionError || (error instanceof Error ? error.message : null);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            Barcha odatlar
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Kategoriyalar bo‘yicha saralang, tahrirlang yoki yangi shablondan
            boshlang
          </p>
        </div>

        <Link
          to="/habits/new"
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#3843FF] text-white text-sm font-semibold hover:bg-[#2B35E0] transition-colors shadow-xs whitespace-nowrap"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Yangi odat</span>
        </Link>
      </div>

      {errMsg && <ErrorBanner message={errMsg} onRetry={() => void refetch()} />}

      {/* Tavsiya etilgan odatlar shablonlari (Routiner Explore uslubida) */}
      <section aria-label="Tavsiya etilgan odatlar" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-sm font-semibold uppercase tracking-wide text-slate-500">
            Tavsiya etilgan odatlar
          </h2>
          <Link
            to="/habits/new"
            className="text-xs font-semibold text-[#3843FF] hover:underline whitespace-nowrap"
          >
            Shaxsiy yaratish →
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          {POPULAR_TEMPLATES.map((tpl) => {
            const Icon = tpl.Icon;
            const search = new URLSearchParams({
              name: tpl.name,
              category: tpl.category,
              color: tpl.color,
            }).toString();

            return (
              <Link
                key={tpl.name}
                to={`/habits/new?${search}`}
                className={`group rounded-2xl border p-4 flex items-center justify-between gap-3 transition-transform hover:-translate-y-0.5 ${tpl.bgClass}`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-2xs ${tpl.iconBgClass}`}
                    aria-hidden="true"
                  >
                    <Icon className="w-5 h-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="font-display text-sm font-bold text-slate-900 truncate">
                      {tpl.name}
                    </p>
                    <p className="text-xs text-slate-600 truncate">
                      {tpl.subtitle}
                    </p>
                  </div>
                </div>
                <span
                  className="w-8 h-8 rounded-full bg-white/90 border border-slate-200/70 flex items-center justify-center text-slate-700 group-hover:bg-[#3843FF] group-hover:text-white group-hover:border-[#3843FF] transition-colors shrink-0"
                  aria-hidden="true"
                >
                  <Plus className="w-4 h-4" />
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Filtrlar paneli */}
      <section className="bg-white border border-slate-200/80 rounded-2xl p-4 sm:p-5 space-y-4 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {/* Aktiv / Arxivlangan tablar */}
          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-xl self-start">
            <button
              type="button"
              onClick={() => setShowArchived(false)}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                !showArchived
                  ? 'bg-white text-[#3843FF] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Faol odatlar ({activeCount})
            </button>
            <button
              type="button"
              onClick={() => setShowArchived(true)}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                showArchived
                  ? 'bg-white text-[#3843FF] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Arxivlangan ({archivedCount})
            </button>
          </div>

          {/* Qidiruv */}
          <div className="relative w-full sm:w-64">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Odat nomi bo‘yicha qidirish..."
              aria-label="Odat nomi bo‘yicha qidirish"
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#3843FF]"
            />
          </div>
        </div>

        {/* Kategoriya filtrlari */}
        <div
          role="group"
          aria-label="Kategoriya filtri"
          className="flex flex-wrap items-center gap-1.5"
        >
          {CATEGORY_FILTERS.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#3843FF] text-white shadow-2xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </section>

      {filteredHabits.length === 0 ? (
        <EmptyState
          title={
            showArchived
              ? 'Arxivlangan odatlar topilmadi'
              : 'Tanlangan filtr bo‘yicha odatlar topilmadi'
          }
          description={
            showArchived
              ? 'Hozircha arxivga olingan odatlar mavjud emas.'
              : 'Filtrlarni tozalang yoki yangi odat qo‘shing.'
          }
          actionLabel={showArchived ? 'Faol odatlarga qaytish' : 'Yangi odat qo‘shish'}
          actionTo={showArchived ? undefined : '/habits/new'}
          onAction={
            showArchived
              ? () => {
                  setShowArchived(false);
                  setSelectedCategory('Barchasi');
                  setSearchQuery('');
                }
              : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredHabits.map((habit) => {
            const busy =
              updateHabitMutation.isPending &&
              updateHabitMutation.variables?.id === habit.id;

            return (
              <article
                key={habit.id}
                className="bg-white border border-slate-200/80 rounded-2xl p-5 flex flex-col justify-between gap-4 hover:border-[#3843FF]/40 transition-colors min-w-0 shadow-2xs"
              >
                <div className="space-y-2 min-w-0">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="w-9 h-9 rounded-full flex items-center justify-center shrink-0 border-2 bg-slate-50"
                        style={{ borderColor: habit.color }}
                        aria-hidden="true"
                      >
                        <span
                          className="w-2.5 h-2.5 rounded-full"
                          style={{ backgroundColor: habit.color }}
                        />
                      </span>
                      <div className="min-w-0">
                        <Link
                          to={`/habits/${habit.id}`}
                          className="font-display text-base font-bold text-slate-900 hover:text-[#3843FF] truncate block"
                        >
                          {habit.name}
                        </Link>
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 mt-0.5">
                          <span>{habit.category}</span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {FREQUENCY_LABEL[habit.frequency] ?? habit.frequency}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">
                            Haftada {habit.targetPerWeek} kun
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">
                            {habit.reminderTime}
                          </span>
                        </div>
                      </div>
                    </div>
                    <span className="text-xs font-mono font-semibold tabular-nums text-slate-700 shrink-0 pt-1">
                      🔥 {habit.currentStreak ?? 0} kun
                    </span>
                  </div>

                  {habit.description && (
                    <p className="text-sm text-slate-600 line-clamp-2 pl-12 break-words">
                      {habit.description}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100">
                  <Link
                    to={`/habits/${habit.id}`}
                    className="text-xs font-semibold text-[#3843FF] hover:underline whitespace-nowrap"
                  >
                    Tafsilot va kalendar →
                  </Link>

                  <div className="flex items-center gap-2">
                    <Link
                      to={`/habits/${habit.id}/edit`}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                    >
                      <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Tahrirlash</span>
                    </Link>

                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        void handleToggleArchive(habit.id, habit.archived)
                      }
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer disabled:opacity-60 whitespace-nowrap"
                    >
                      {habit.archived ? (
                        <>
                          <ArchiveRestore className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Tiklash</span>
                        </>
                      ) : (
                        <>
                          <Archive className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Arxivlash</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
