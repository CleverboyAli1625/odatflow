import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ErrorBanner } from '../components/ErrorBanner';
import { LoadingSkeleton } from '../components/LoadingSkeleton';
import {
  useCreateHabitMutation,
  useHabitDetailQuery,
  useUpdateHabitMutation,
} from '../hooks/useHabits';
import { trackEvent } from '../lib/analytics';
import { habitFormSchema, type HabitFormValues } from '../lib/schemas';
import type { HabitCategory, HabitFrequency } from '../types/habit';

const COLOR_PRESETS = [
  { hex: '#3843FF', label: 'Qirollik ko‘ki' },
  { hex: '#22C55E', label: 'Yashil' },
  { hex: '#0284C7', label: 'Moviy' },
  { hex: '#4F46E5', label: 'Indigo' },
  { hex: '#D97706', label: 'Qahrabo' },
  { hex: '#E11D48', label: 'Qizil' },
];

const CATEGORIES: HabitCategory[] = [
  'Salomatlik',
  "Ta'lim",
  'Ish',
  'Sport',
  'Shaxsiy',
];

const FREQUENCIES: Array<{ value: HabitFrequency; label: string }> = [
  { value: 'daily', label: 'Har kuni' },
  { value: 'weekdays', label: 'Ish kunlari (Du–Ju)' },
  { value: 'weekly', label: 'Haftalik' },
];

export function HabitFormPage() {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const habitId = id ? Number(id) : 0;
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const detailQuery = useHabitDetailQuery(habitId);
  const createMutation = useCreateHabitMutation();
  const updateMutation = useUpdateHabitMutation();
  const [submitError, setSubmitError] = useState<string | null>(null);

  const initialName = !isEdit ? searchParams.get('name') ?? '' : '';
  const paramCategory = !isEdit ? searchParams.get('category') : null;
  const initialCategory: HabitCategory =
    paramCategory && CATEGORIES.includes(paramCategory as HabitCategory)
      ? (paramCategory as HabitCategory)
      : 'Salomatlik';
  const paramColor = !isEdit ? searchParams.get('color') : null;
  const initialColor =
    paramColor && /^#[0-9a-fA-F]{6}$/.test(paramColor) ? paramColor : '#3843FF';

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<HabitFormValues>({
    resolver: zodResolver(habitFormSchema),
    defaultValues: {
      name: initialName,
      description: '',
      category: initialCategory,
      frequency: 'daily',
      targetPerWeek: 7,
      reminderTime: '08:00',
      color: initialColor,
    },
  });

  const selectedColor = watch('color');

  useEffect(() => {
    if (isEdit && detailQuery.data?.habit) {
      const h = detailQuery.data.habit;
      reset({
        name: h.name,
        description: h.description ?? '',
        category: h.category,
        frequency: h.frequency,
        targetPerWeek: h.targetPerWeek,
        reminderTime: h.reminderTime,
        color: h.color,
      });
    }
  }, [isEdit, detailQuery.data, reset]);

  const isValidEditId = !isEdit || (Number.isInteger(habitId) && habitId > 0);

  if (!isValidEditId) {
    return (
      <div className="max-w-2xl mx-auto space-y-4">
        <ErrorBanner message="Tahrirlash uchun yaroqsiz odat identifikatori" />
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

  if (isEdit && detailQuery.isLoading) {
    return <LoadingSkeleton rows={2} />;
  }

  if (isEdit && detailQuery.error) {
    return (
      <div className="max-w-2xl mx-auto space-y-4">
        <ErrorBanner
          message={
            detailQuery.error instanceof Error
              ? detailQuery.error.message
              : 'Odatni yuklashda xatolik yuz berdi'
          }
          onRetry={() => void detailQuery.refetch()}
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

  const onSubmit = async (values: HabitFormValues) => {
    setSubmitError(null);
    const payload = {
      name: values.name.trim(),
      description: values.description.trim() || null,
      category: values.category,
      frequency: values.frequency,
      targetPerWeek: Number(values.targetPerWeek),
      reminderTime: values.reminderTime,
      color: values.color,
    };

    try {
      if (isEdit && habitId) {
        await updateMutation.mutateAsync({ id: habitId, body: payload });
        navigate(`/habits/${habitId}`);
      } else {
        const res = await createMutation.mutateAsync(payload);
        trackEvent('habit_create', {
          category: payload.category,
          frequency: payload.frequency,
        });
        navigate(`/habits/${res.habit.id}`);
      }
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : 'Maʼlumotlarni saqlashda xatolik yuz berdi'
      );
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="space-y-2">
        <Link
          to={isEdit ? `/habits/${habitId}` : '/habits'}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-900"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Orqaga qaytish</span>
        </Link>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
          {isEdit ? 'Odatni tahrirlash' : 'Yangi odat yaratish'}
        </h1>
        <p className="text-sm text-slate-500">
          Odat nomi, toifasi, haftalik maqsadi, eslatma vaqti va rangini belgilang.
        </p>
      </div>

      {submitError && <ErrorBanner message={submitError} />}

      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="bg-white border border-slate-200/80 rounded-2xl p-6 space-y-5 shadow-2xs"
      >
        {/* Odat nomi (title) */}
        <div className="space-y-1.5">
          <label
            htmlFor="habit-name"
            className="block text-sm font-medium text-slate-900"
          >
            Odat nomi <span className="text-red-600">*</span>
          </label>
          <input
            id="habit-name"
            type="text"
            maxLength={100}
            placeholder="Masalan: Tonggi 20 daqiqa yugurish"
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

        {/* Tavsif */}
        <div className="space-y-1.5">
          <label
            htmlFor="habit-description"
            className="block text-sm font-medium text-slate-900"
          >
            Tavsif (ixtiyoriy)
          </label>
          <textarea
            id="habit-description"
            rows={3}
            maxLength={300}
            placeholder="Nima uchun bu odat muhim va qanday bajariladi..."
            {...register('description')}
            aria-invalid={Boolean(errors.description)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#3843FF]"
          />
          {errors.description && (
            <p role="alert" className="text-xs text-red-600">
              {errors.description.message}
            </p>
          )}
        </div>

        {/* Kategoriya va chastota */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label
              htmlFor="habit-category"
              className="block text-sm font-medium text-slate-900"
            >
              Kategoriya
            </label>
            <select
              id="habit-category"
              {...register('category')}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-[#3843FF]"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="habit-frequency"
              className="block text-sm font-medium text-slate-900"
            >
              Chastota (rejim)
            </label>
            <select
              id="habit-frequency"
              {...register('frequency')}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-[#3843FF]"
            >
              {FREQUENCIES.map((freq) => (
                <option key={freq.value} value={freq.value}>
                  {freq.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Haftalik maqsad va eslatma vaqti */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label
              htmlFor="habit-target"
              className="block text-sm font-medium text-slate-900"
            >
              Haftalik maqsad (kun)
            </label>
            <input
              id="habit-target"
              type="number"
              min={1}
              max={7}
              {...register('targetPerWeek', { valueAsNumber: true })}
              aria-invalid={Boolean(errors.targetPerWeek)}
              className={`w-full px-3.5 py-2.5 rounded-xl border text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 ${
                errors.targetPerWeek
                  ? 'border-red-400 focus:ring-red-500'
                  : 'border-slate-200 focus:ring-[#3843FF]'
              }`}
            />
            {errors.targetPerWeek && (
              <p role="alert" className="text-xs text-red-600">
                {errors.targetPerWeek.message}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="habit-reminder-time"
              className="block text-sm font-medium text-slate-900"
            >
              Eslatma vaqti (Toshkent)
            </label>
            <input
              id="habit-reminder-time"
              type="time"
              {...register('reminderTime')}
              aria-invalid={Boolean(errors.reminderTime)}
              className={`w-full px-3.5 py-2.5 rounded-xl border text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 ${
                errors.reminderTime
                  ? 'border-red-400 focus:ring-red-500'
                  : 'border-slate-200 focus:ring-[#3843FF]'
              }`}
            />
            {errors.reminderTime && (
              <p role="alert" className="text-xs text-red-600">
                {errors.reminderTime.message}
              </p>
            )}
          </div>
        </div>

        {/* Rang tanlash */}
        <div className="space-y-2">
          <span className="block text-sm font-medium text-slate-900">
            Odat rangi
          </span>
          <div className="flex flex-wrap items-center gap-2.5">
            {COLOR_PRESETS.map((preset) => {
              const selected =
                selectedColor?.toLowerCase() === preset.hex.toLowerCase();
              return (
                <button
                  key={preset.hex}
                  type="button"
                  onClick={() =>
                    setValue('color', preset.hex, { shouldValidate: true })
                  }
                  aria-label={`${preset.label} (${preset.hex})`}
                  aria-pressed={selected}
                  className={`w-9 h-9 rounded-xl border transition-transform cursor-pointer ${
                    selected
                      ? 'ring-2 ring-[#3843FF] ring-offset-2 scale-105 border-transparent'
                      : 'border-slate-200 hover:scale-105'
                  }`}
                  style={{ backgroundColor: preset.hex }}
                />
              );
            })}

            <label className="inline-flex items-center gap-2 text-xs text-slate-600 ml-2">
              <span>Boshqa:</span>
              <input
                type="color"
                value={selectedColor}
                onChange={(e) =>
                  setValue('color', e.target.value, { shouldValidate: true })
                }
                aria-label="Maxsus rang tanlash"
                className="w-9 h-9 rounded-lg cursor-pointer border border-slate-200 bg-white p-0.5"
              />
            </label>
          </div>
          {errors.color && (
            <p role="alert" className="text-xs text-red-600">
              {errors.color.message}
            </p>
          )}
        </div>

        <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
          <Link
            to={isEdit ? `/habits/${habitId}` : '/habits'}
            className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
          >
            Bekor qilish
          </Link>
          <button
            type="submit"
            disabled={isSubmitting}
            className="px-5 py-2.5 rounded-xl bg-[#3843FF] text-white text-sm font-semibold hover:bg-[#2B35E0] transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
          >
            {isSubmitting
              ? 'Saqlanmoqda...'
              : isEdit
              ? 'O‘zgarishlarni saqlash'
              : 'Odatni saqlash'}
          </button>
        </div>
      </form>
    </div>
  );
}
