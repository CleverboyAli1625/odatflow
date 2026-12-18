import { useEffect, useState } from 'react';
import { Check, ChevronRight, MessageSquarePlus, SkipForward } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Habit } from '../types/habit';

export const MOOD_OPTIONS: Array<{ value: number; emoji: string; label: string }> = [
  { value: 1, emoji: '😞', label: 'Juda past (1)' },
  { value: 2, emoji: '😕', label: 'Past (2)' },
  { value: 3, emoji: '😐', label: 'O‘rtacha (3)' },
  { value: 4, emoji: '🙂', label: 'Yaxshi (4)' },
  { value: 5, emoji: '🤩', label: 'Aʼlo (5)' },
];

interface TodayHabitCardProps {
  habit: Habit;
  busy?: boolean;
  onAction: (payload: {
    habit: Habit;
    action: 'complete' | 'skip' | 'undo' | 'updateMeta';
    mood?: number | null;
    note?: string | null;
  }) => Promise<unknown>;
}

export function TodayHabitCard({
  habit,
  busy = false,
  onAction,
}: TodayHabitCardProps) {
  const [selectedMood, setSelectedMood] = useState<number | null>(
    habit.todayMood ?? null
  );
  const [noteOpen, setNoteOpen] = useState(Boolean(habit.todayNote));
  const [noteText, setNoteText] = useState(habit.todayNote ?? '');
  const [savingMeta, setSavingMeta] = useState(false);

  useEffect(() => {
    setSelectedMood(habit.todayMood ?? null);
    setNoteText(habit.todayNote ?? '');
  }, [habit.todayMood, habit.todayNote]);

  const isCompleted = habit.todayStatus === 'completed';
  const isSkipped = habit.todayStatus === 'skipped';

  const handleComplete = () => {
    void onAction({
      habit,
      action: 'complete',
      mood: selectedMood,
      note: noteText.trim() || null,
    });
  };

  const handleSkip = () => {
    void onAction({
      habit,
      action: 'skip',
      mood: selectedMood,
      note: noteText.trim() || null,
    });
  };

  const handleMoodClick = async (moodValue: number) => {
    const nextMood = selectedMood === moodValue ? null : moodValue;
    setSelectedMood(nextMood);
    if (habit.todayCheckInId) {
      setSavingMeta(true);
      try {
        await onAction({
          habit,
          action: 'updateMeta',
          mood: nextMood,
          note: noteText.trim() || null,
        });
      } finally {
        setSavingMeta(false);
      }
    }
  };

  const handleSaveNote = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingMeta(true);
    try {
      await onAction({
        habit,
        action: habit.todayCheckInId ? 'updateMeta' : 'complete',
        mood: selectedMood,
        note: noteText.trim() || null,
      });
    } finally {
      setSavingMeta(false);
    }
  };

  return (
    <article
      className={`bg-white border rounded-2xl p-4 sm:p-5 transition-colors duration-150 space-y-3.5 ${
        isCompleted
          ? 'border-emerald-200 bg-emerald-50/15'
          : isSkipped
          ? 'border-amber-200 bg-amber-50/15'
          : 'border-slate-200/80 hover:border-[#3843FF]/35'
      }`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5 min-w-0">
          {/* Chap tarafdagi Routiner aylana progress/indikator belgisi */}
          <div
            className="relative w-11 h-11 rounded-full shrink-0 flex items-center justify-center border-2 transition-colors"
            style={{
              borderColor: isCompleted ? habit.color : '#E2E8F0',
              backgroundColor: isCompleted ? `${habit.color}18` : '#F8FAFC',
            }}
            aria-hidden="true"
          >
            {isCompleted ? (
              <Check className="w-5 h-5" style={{ color: habit.color }} />
            ) : (
              <span
                className="w-3 h-3 rounded-full"
                style={{ backgroundColor: habit.color }}
              />
            )}
          </div>

          <div className="min-w-0 space-y-1">
            <Link
              to={`/habits/${habit.id}`}
              className="font-display text-base font-semibold text-slate-900 hover:text-[#3843FF] block truncate"
            >
              {habit.name}
            </Link>

            {habit.description && (
              <p className="text-xs sm:text-sm text-slate-600 line-clamp-2 break-words">
                {habit.description}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
              <span className="font-mono tabular-nums font-medium text-slate-800">
                🔥 {habit.currentStreak ?? 0} kun
              </span>
              <span aria-hidden="true">·</span>
              <span>{habit.category}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{habit.reminderTime}</span>
              {isCompleted && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-emerald-700 font-medium">Bajarildi</span>
                </>
              )}
              {isSkipped && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-amber-700 font-medium">O‘tkazildi</span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0 sm:pl-0 pl-14">
          <button
            type="button"
            disabled={busy}
            onClick={handleComplete}
            aria-pressed={isCompleted}
            aria-label={
              isCompleted
                ? `${habit.name} — bajarilgan, bekor qilish`
                : `${habit.name} — bajardim`
            }
            className={`inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-sm font-medium transition-colors duration-150 cursor-pointer disabled:opacity-60 whitespace-nowrap shrink-0 min-h-[42px] ${
              isCompleted
                ? 'bg-[#22C55E] text-white hover:bg-[#16A34A]'
                : 'bg-[#3843FF] text-white hover:bg-[#2B35E0]'
            }`}
          >
            <Check className="w-4 h-4" aria-hidden="true" />
            <span>{isCompleted ? 'Bajarildi' : 'Bajardim'}</span>
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={handleSkip}
            aria-pressed={isSkipped}
            aria-label={
              isSkipped
                ? `${habit.name} — o‘tkazilgan, bekor qilish`
                : `${habit.name} — o‘tkazdim`
            }
            className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border text-sm font-medium transition-colors duration-150 cursor-pointer disabled:opacity-60 whitespace-nowrap shrink-0 min-h-[42px] ${
              isSkipped
                ? 'bg-amber-100 border-amber-300 text-amber-900 hover:bg-amber-200'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <SkipForward className="w-4 h-4" aria-hidden="true" />
            <span>{isSkipped ? 'O‘tkazildi' : 'O‘tkazdim'}</span>
          </button>

          <Link
            to={`/habits/${habit.id}`}
            aria-label={`${habit.name} — tafsilotlar`}
            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 min-h-[42px]"
          >
            <span>Tafsilot</span>
            <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>

      {/* Kayfiyat (1-5 emoji) va izoh qatori */}
      <div className="sm:pl-14 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-slate-500">Kayfiyat:</span>
          <div
            role="group"
            aria-label={`${habit.name} uchun kayfiyat`}
            className="inline-flex items-center gap-1"
          >
            {MOOD_OPTIONS.map((m) => {
              const active = selectedMood === m.value;
              return (
                <button
                  key={m.value}
                  type="button"
                  disabled={busy || savingMeta}
                  onClick={() => void handleMoodClick(m.value)}
                  aria-label={m.label}
                  aria-pressed={active}
                  title={m.label}
                  className={`w-8 h-8 rounded-xl text-base flex items-center justify-center transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#EEF0FF] ring-2 ring-[#3843FF]'
                      : 'hover:bg-slate-100 opacity-75 hover:opacity-100'
                  }`}
                >
                  {m.emoji}
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setNoteOpen((prev) => !prev)}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-[#3843FF] cursor-pointer whitespace-nowrap"
        >
          <MessageSquarePlus className="w-3.5 h-3.5" aria-hidden="true" />
          <span>
            {noteOpen
              ? 'Izohni yopish'
              : habit.todayNote
              ? 'Izohni tahrirlash'
              : 'Izoh qo‘shish'}
          </span>
        </button>
      </div>

      {noteOpen && (
        <form
          onSubmit={(e) => void handleSaveNote(e)}
          className="sm:pl-14 flex flex-col sm:flex-row gap-2"
        >
          <input
            type="text"
            value={noteText}
            maxLength={300}
            onChange={(e) => setNoteText(e.target.value)}
            placeholder="Bugungi bajarilish haqida qisqa izoh..."
            aria-label="Bugungi check-in izohi"
            className="flex-1 px-3.5 py-2 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#3843FF]"
          />
          <button
            type="submit"
            disabled={busy || savingMeta}
            className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-medium hover:bg-slate-800 cursor-pointer disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            {savingMeta ? 'Saqlanmoqda...' : 'Izohni saqlash'}
          </button>
        </form>
      )}
    </article>
  );
}
