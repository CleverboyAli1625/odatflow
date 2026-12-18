import { useState } from 'react';
import { BellRing, Check, CheckCheck, RefreshCw } from 'lucide-react';
import { EmptyState } from '../components/EmptyState';
import { ErrorBanner } from '../components/ErrorBanner';
import { LoadingSkeleton } from '../components/LoadingSkeleton';
import { useReminders } from '../hooks/useReminders';
import { formatTashkentDateUz } from '../lib/tashkentDate';

export function RemindersPage() {
  const {
    reminders,
    unreadCount,
    loading,
    error,
    isBusy,
    refetch,
    markRead,
    markAllRead,
    checkDue,
    sendTest,
  } = useReminders();

  const [actionError, setActionError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  if (loading && reminders.length === 0) {
    return <LoadingSkeleton rows={3} />;
  }

  const handleCheckDue = async () => {
    setActionError(null);
    setNotice(null);
    try {
      const res = await checkDue();
      setNotice(
        res.createdCount > 0
          ? `${res.createdCount} ta yangi eslatma yaratildi.`
          : 'Hozircha muddati kelgan yangi eslatmalar yo‘q.'
      );
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : 'Eslatmalarni tekshirishda xatolik yuz berdi'
      );
    }
  };

  const handleTest = async () => {
    setActionError(null);
    setNotice(null);
    try {
      await sendTest();
      setNotice('Sinov eslatmasi muvaffaqiyatli yuborildi.');
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : 'Sinov eslatmasini yuborishda xatolik yuz berdi'
      );
    }
  };

  const handleMarkRead = async (id: number) => {
    setActionError(null);
    try {
      await markRead(id);
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : 'Eslatmani o‘qilgan qilishda xatolik yuz berdi'
      );
    }
  };

  const handleMarkAllRead = async () => {
    setActionError(null);
    try {
      await markAllRead();
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : 'Barcha eslatmalarni o‘qilgan qilishda xatolik yuz berdi'
      );
    }
  };

  const errMsg = actionError || error;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            Kunlik eslatmalar
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Asia/Tashkent vaqti bo‘yicha kunlik bildirishnomalar · O‘qilmagan:{' '}
            <span className="font-mono tabular-nums font-semibold text-[#3843FF]">
              {unreadCount} ta
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={isBusy}
            onClick={() => void handleCheckDue()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer disabled:opacity-60 whitespace-nowrap"
          >
            <RefreshCw className="w-4 h-4" aria-hidden="true" />
            <span>Muddatini tekshirish</span>
          </button>

          <button
            type="button"
            disabled={isBusy}
            onClick={() => void handleTest()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer disabled:opacity-60 whitespace-nowrap"
          >
            <BellRing className="w-4 h-4" aria-hidden="true" />
            <span>Sinov eslatmasi</span>
          </button>

          {unreadCount > 0 && (
            <button
              type="button"
              disabled={isBusy}
              onClick={() => void handleMarkAllRead()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs sm:text-sm font-semibold hover:bg-slate-800 cursor-pointer disabled:opacity-60 whitespace-nowrap"
            >
              <CheckCheck className="w-4 h-4" aria-hidden="true" />
              <span>Barchasini o‘qilgan qilish</span>
            </button>
          )}
        </div>
      </div>

      {errMsg && <ErrorBanner message={errMsg} onRetry={() => void refetch()} />}

      {notice && (
        <div
          role="status"
          className="px-4 py-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-800"
        >
          {notice}
        </div>
      )}

      {reminders.length === 0 ? (
        <EmptyState
          title="Hozircha eslatmalar yo‘q"
          description="Odatlar vaqti kelganda eslatmalar bu yerda paydo bo‘ladi yoki hozir sinov eslatmasini yuborishingiz mumkin."
          actionLabel="Sinov eslatmasini yuborish"
          onAction={() => void handleTest()}
        />
      ) : (
        <section aria-label="Eslatmalar ro‘yxati" className="space-y-3">
          {reminders.map((rem) => (
            <article
              key={rem.id}
              className={`bg-white border rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors shadow-2xs ${
                rem.isRead
                  ? 'border-slate-200/80 opacity-80'
                  : 'border-[#3843FF]/40 bg-[#EEF0FF]/25'
              }`}
            >
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-display text-base font-bold text-slate-900 break-words">
                    {rem.title}
                  </h2>
                  {!rem.isRead && (
                    <span className="text-xs font-semibold text-[#3843FF]">
                      · Yangi
                    </span>
                  )}
                </div>

                <p className="text-sm text-slate-600 break-words">{rem.message}</p>

                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <span className="font-mono tabular-nums">
                    {formatTashkentDateUz(rem.date)} · {rem.scheduledTime}
                  </span>
                  {rem.habitName && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>{rem.habitName}</span>
                    </>
                  )}
                  <span aria-hidden="true">·</span>
                  <span>{rem.isRead ? 'O‘qilgan' : 'O‘qilmagan'}</span>
                </div>
              </div>

              {!rem.isRead && (
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => void handleMarkRead(rem.id)}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#3843FF] text-white text-xs sm:text-sm font-semibold hover:bg-[#2B35E0] cursor-pointer disabled:opacity-60 whitespace-nowrap shrink-0 min-h-[40px]"
                >
                  <Check className="w-4 h-4" aria-hidden="true" />
                  <span>O‘qilgan deb belgilash</span>
                </button>
              )}
            </article>
          ))}
        </section>
      )}
    </div>
  );
}
