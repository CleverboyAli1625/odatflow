import { useEffect, useMemo, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Award,
  ChevronRight,
  Cookie,
  FileText,
  Flame,
  LogOut,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { ErrorBanner } from '../components/ErrorBanner';
import { LoadingSkeleton } from '../components/LoadingSkeleton';
import { useAuth } from '../hooks/useAuth';
import { useStats } from '../hooks/useStats';
import { openCookieSettingsModal } from '../lib/analytics';
import { profileFormSchema, type ProfileFormValues } from '../lib/schemas';
import { formatTimestampTashkentUz } from '../lib/tashkentDate';

type ProfileTab = 'settings' | 'achievements';

export function ProfilePage() {
  const { user, isAuthLoading, updateProfile, logout } = useAuth();
  const { habits, checkIns } = useStats();
  const [activeTab, setActiveTab] = useState<ProfileTab>('settings');
  const [serverError, setServerError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileFormSchema),
    defaultValues: {
      name: user?.name ?? '',
      dailyReminderTime: user?.dailyReminderTime ?? '08:30',
      remindersEnabled: user?.remindersEnabled ?? true,
    },
  });

  const remindersEnabled = watch('remindersEnabled');

  useEffect(() => {
    if (user) {
      reset({
        name: user.name,
        dailyReminderTime: user.dailyReminderTime,
        remindersEnabled: user.remindersEnabled,
      });
    }
  }, [user, reset]);

  const completedCheckInsCount = useMemo(
    () => checkIns.filter((c) => c.status === 'completed').length,
    [checkIns]
  );

  const bestStreak = useMemo(
    () => habits.reduce((max, h) => Math.max(max, h.longestStreak ?? 0), 0),
    [habits]
  );

  const achievements = useMemo(
    () => [
      {
        id: 'first-step',
        title: 'Birinchi qadam',
        description: 'Kamida 1 ta faol odat yaratilgan va bajarilgan',
        unlocked: habits.length >= 1 && completedCheckInsCount >= 1,
        progressLabel: `${Math.min(completedCheckInsCount, 1)} / 1 check-in`,
      },
      {
        id: 'ten-checkins',
        title: 'Barqaror ritm',
        description: 'Jami 10 ta check-in bajarildi',
        unlocked: completedCheckInsCount >= 10,
        progressLabel: `${Math.min(completedCheckInsCount, 10)} / 10 check-in`,
      },
      {
        id: 'week-streak',
        title: '7 kunlik seriya',
        description: 'Bir odat bo‘yicha 7 kun ketma-ket streak yig‘ildi',
        unlocked: bestStreak >= 7,
        progressLabel: `${Math.min(bestStreak, 7)} / 7 kun`,
      },
      {
        id: 'three-habits',
        title: 'Ko‘p qirrali reja',
        description: 'Kamida 3 ta faol odat parallel kuzatilmoqda',
        unlocked: habits.length >= 3,
        progressLabel: `${Math.min(habits.length, 3)} / 3 odat`,
      },
    ],
    [habits.length, completedCheckInsCount, bestStreak]
  );

  if (isAuthLoading || !user) {
    return <LoadingSkeleton rows={2} />;
  }

  const avatarInitials =
    user.name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('') || 'O';

  const onSubmit = async (values: ProfileFormValues) => {
    setServerError(null);
    setSavedNotice(null);
    try {
      await updateProfile({
        name: values.name.trim(),
        dailyReminderTime: values.dailyReminderTime,
        remindersEnabled: values.remindersEnabled,
      });
      setSavedNotice('Profil sozlamalari muvaffaqiyatli saqlandi.');
    } catch (err) {
      setServerError(
        err instanceof Error
          ? err.message
          : 'Profilni yangilashda xatolik yuz berdi'
      );
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
          Profil va sozlamalar
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Shaxsiy hisob, kunlik eslatmalar, yutuqlar va maxfiylik boshqaruvi
        </p>
      </div>

      {/* Routiner Profil header kartasi */}
      <section className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-2xs space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <div className="w-14 h-14 rounded-full bg-linear-to-br from-[#3843FF] to-[#5B65FF] text-white font-display font-bold text-xl flex items-center justify-center shrink-0 shadow-sm">
              {avatarInitials}
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-lg font-bold text-slate-900 truncate">
                {user.name}
              </h2>
              <p className="text-sm text-slate-500 truncate">{user.email}</p>
              <p className="text-xs text-slate-400 font-mono tabular-nums mt-0.5">
                {user.role === 'admin' ? 'Administrator' : 'Talaba'} · A’zo:{' '}
                {formatTimestampTashkentUz(user.createdAt)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="rounded-xl bg-[#EEF0FF] px-3.5 py-2 text-center">
              <p className="text-[11px] font-semibold text-[#3843FF]">
                Check-in
              </p>
              <p className="font-display text-base font-bold font-mono tabular-nums text-slate-900">
                {completedCheckInsCount}
              </p>
            </div>
            <div className="rounded-xl bg-amber-50 border border-amber-200/70 px-3.5 py-2 text-center">
              <p className="text-[11px] font-semibold text-amber-700 inline-flex items-center gap-1">
                <Flame className="w-3 h-3 text-amber-500" aria-hidden="true" />
                <span>Eng uzun</span>
              </p>
              <p className="font-display text-base font-bold font-mono tabular-nums text-slate-900">
                {bestStreak} kun
              </p>
            </div>
          </div>
        </div>

        {/* Segmentlangan tablar: Sozlamalar | Yutuqlar */}
        <div className="grid grid-cols-2 p-1 bg-slate-100 rounded-xl">
          <button
            type="button"
            onClick={() => setActiveTab('settings')}
            className={`py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors cursor-pointer ${
              activeTab === 'settings'
                ? 'bg-white text-[#3843FF] shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Sozlamalar
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('achievements')}
            className={`py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors cursor-pointer ${
              activeTab === 'achievements'
                ? 'bg-white text-[#3843FF] shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Yutuqlar ({achievements.filter((a) => a.unlocked).length}/
            {achievements.length})
          </button>
        </div>
      </section>

      {serverError && <ErrorBanner message={serverError} />}

      {savedNotice && (
        <div
          role="status"
          className="px-4 py-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-800"
        >
          {savedNotice}
        </div>
      )}

      {activeTab === 'settings' ? (
        <>
          {/* Umumiy sozlamalar formasi */}
          <form
            onSubmit={handleSubmit(onSubmit)}
            noValidate
            className="bg-white border border-slate-200/80 rounded-2xl p-6 space-y-5 shadow-2xs"
          >
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Umumiy
            </h3>

            <div className="space-y-1.5">
              <label
                htmlFor="profile-name"
                className="block text-sm font-medium text-slate-900"
              >
                Ismingiz
              </label>
              <input
                id="profile-name"
                type="text"
                maxLength={80}
                {...register('name')}
                aria-invalid={Boolean(errors.name)}
                className={`w-full px-3.5 py-2.5 rounded-xl border text-sm text-slate-900 focus:outline-none focus:ring-2 ${
                  errors.name
                    ? 'border-red-400 focus:ring-red-500'
                    : 'border-slate-200 focus:ring-[#3843FF]'
                }`}
              />
              {errors.name && (
                <p role="alert" className="text-xs text-red-600">
                  {errors.name.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="profile-reminder-time"
                className="block text-sm font-medium text-slate-900"
              >
                Kunlik eslatma vaqti (Asia/Tashkent)
              </label>
              <input
                id="profile-reminder-time"
                type="time"
                {...register('dailyReminderTime')}
                aria-invalid={Boolean(errors.dailyReminderTime)}
                className={`w-full sm:w-52 px-3.5 py-2.5 rounded-xl border text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 ${
                  errors.dailyReminderTime
                    ? 'border-red-400 focus:ring-red-500'
                    : 'border-slate-200 focus:ring-[#3843FF]'
                }`}
              />
              {errors.dailyReminderTime && (
                <p role="alert" className="text-xs text-red-600">
                  {errors.dailyReminderTime.message}
                </p>
              )}
            </div>

            {/* iOS-uslubidagi yashil toggle switch (Routiner Settings) */}
            <div className="flex items-center justify-between gap-4 py-2 border-t border-slate-100">
              <div>
                <p className="text-sm font-medium text-slate-900">
                  Kunlik eslatmalarni yoqish
                </p>
                <p className="text-xs text-slate-500">
                  Belgilangan vaqtda kunlik bildirishnomalar yaratiladi
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={remindersEnabled}
                aria-label="Kunlik eslatmalarni yoqish"
                onClick={() =>
                  setValue('remindersEnabled', !remindersEnabled, {
                    shouldDirty: true,
                  })
                }
                className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                  remindersEnabled ? 'bg-[#22C55E]' : 'bg-slate-200'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`pointer-events-none inline-block h-6 w-6 rounded-full bg-white shadow-sm transition-transform ${
                    remindersEnabled ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => void logout()}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-red-200 text-sm font-medium text-red-600 hover:bg-red-50 cursor-pointer whitespace-nowrap"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
                <span>Chiqish</span>
              </button>

              <button
                type="submit"
                disabled={isSubmitting}
                className="px-5 py-2.5 rounded-xl bg-[#3843FF] text-white text-sm font-semibold hover:bg-[#2B35E0] transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
              >
                {isSubmitting ? 'Saqlanmoqda...' : 'Saqlash'}
              </button>
            </div>
          </form>

          {/* Huquqiy ma'lumotlar va cookie boshqaruvi (Routiner Settings ro'yxati) */}
          <section className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden shadow-2xs">
            <div className="px-6 pt-5 pb-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Huquqiy maʼlumotlar va cookie
              </h3>
            </div>

            <div className="divide-y divide-slate-100">
              <button
                type="button"
                onClick={() => openCookieSettingsModal()}
                className="w-full px-6 py-4 flex items-center justify-between gap-3 text-left hover:bg-slate-50/70 transition-colors cursor-pointer"
              >
                <span className="inline-flex items-center gap-3 text-sm font-medium text-slate-900">
                  <Cookie className="w-4 h-4 text-[#3843FF]" aria-hidden="true" />
                  <span>Cookie sozlamalari va rozilik</span>
                </span>
                <ChevronRight className="w-4 h-4 text-slate-400" aria-hidden="true" />
              </button>

              <Link
                to="/privacy"
                className="px-6 py-4 flex items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors"
              >
                <span className="inline-flex items-center gap-3 text-sm font-medium text-slate-900">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                  <span>Maxfiylik siyosati</span>
                </span>
                <ChevronRight className="w-4 h-4 text-slate-400" aria-hidden="true" />
              </Link>

              <Link
                to="/terms"
                className="px-6 py-4 flex items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors"
              >
                <span className="inline-flex items-center gap-3 text-sm font-medium text-slate-900">
                  <FileText className="w-4 h-4 text-slate-600" aria-hidden="true" />
                  <span>Foydalanish shartlari</span>
                </span>
                <ChevronRight className="w-4 h-4 text-slate-400" aria-hidden="true" />
              </Link>

              <Link
                to="/cookies"
                className="px-6 py-4 flex items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors"
              >
                <span className="inline-flex items-center gap-3 text-sm font-medium text-slate-900">
                  <Cookie className="w-4 h-4 text-amber-600" aria-hidden="true" />
                  <span>Cookie siyosati</span>
                </span>
                <ChevronRight className="w-4 h-4 text-slate-400" aria-hidden="true" />
              </Link>
            </div>
          </section>
        </>
      ) : (
        <section
          aria-label="Yutuqlar ro‘yxati"
          className="space-y-3"
        >
          {achievements.map((item) => (
            <div
              key={item.id}
              className={`rounded-2xl border p-5 flex items-center justify-between gap-4 shadow-2xs ${
                item.unlocked
                  ? 'bg-white border-amber-200'
                  : 'bg-white/70 border-slate-200/80 opacity-80'
              }`}
            >
              <div className="flex items-center gap-4 min-w-0">
                <span
                  className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 ${
                    item.unlocked
                      ? 'bg-[#FFCA42]/25 text-amber-700'
                      : 'bg-slate-100 text-slate-400'
                  }`}
                  aria-hidden="true"
                >
                  {item.unlocked ? (
                    <Award className="w-5 h-5" />
                  ) : (
                    <Sparkles className="w-5 h-5" />
                  )}
                </span>
                <div className="min-w-0">
                  <p className="font-display text-sm sm:text-base font-bold text-slate-900">
                    {item.title}
                  </p>
                  <p className="text-xs sm:text-sm text-slate-500">
                    {item.description}
                  </p>
                </div>
              </div>

              <span
                className={`text-xs font-mono font-semibold tabular-nums shrink-0 ${
                  item.unlocked ? 'text-emerald-600' : 'text-slate-500'
                }`}
              >
                {item.unlocked ? 'Ochildi ✓' : item.progressLabel}
              </span>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
