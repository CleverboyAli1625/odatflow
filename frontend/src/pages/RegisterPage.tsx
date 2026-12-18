import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ErrorBanner } from '../components/ErrorBanner';
import { useAuth } from '../hooks/useAuth';
import { openCookieSettingsModal, trackEvent } from '../lib/analytics';
import { registerFormSchema, type RegisterFormValues } from '../lib/schemas';

export function RegisterPage() {
  const { isAuthenticated, isAuthLoading, register: registerAccount } = useAuth();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerFormSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
    },
  });

  if (!isAuthLoading && isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  const onSubmit = async (values: RegisterFormValues) => {
    setServerError(null);
    try {
      await registerAccount(values);
      trackEvent('sign_up', { method: 'email' });
      navigate('/', { replace: true });
    } catch (err) {
      setServerError(
        err instanceof Error
          ? err.message
          : 'Ro‘yxatdan o‘tishda xatolik yuz berdi'
      );
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F9FF] flex flex-col items-center justify-center px-4 py-10 gap-6">
      <div className="w-full max-w-md bg-white border border-slate-200/80 rounded-2xl p-6 sm:p-8 space-y-6 shadow-sm">
        <div className="space-y-1.5">
          <Link
            to="/login"
            className="inline-flex items-center gap-2.5 font-display text-xl font-bold tracking-tight text-slate-900"
          >
            <span className="w-8 h-8 rounded-xl bg-[#3843FF] text-white flex items-center justify-center text-base font-bold">
              O
            </span>
            <span>OdatFlow</span>
          </Link>
          <h1 className="font-display text-2xl font-bold text-slate-900 pt-2">
            Ro‘yxatdan o‘tish
          </h1>
          <p className="text-sm text-slate-500">
            Yangi hisob ochib, o‘z odatlaringizni kuzatishni boshlang.
          </p>
        </div>

        {serverError && <ErrorBanner message={serverError} />}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <div className="space-y-1.5">
            <label
              htmlFor="register-name"
              className="block text-sm font-medium text-slate-900"
            >
              Ismingiz
            </label>
            <input
              id="register-name"
              type="text"
              autoComplete="name"
              placeholder="Masalan: Azizbek"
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
              htmlFor="register-email"
              className="block text-sm font-medium text-slate-900"
            >
              Email manzili
            </label>
            <input
              id="register-email"
              type="email"
              autoComplete="email"
              placeholder="ism@example.uz"
              {...register('email')}
              aria-invalid={Boolean(errors.email)}
              className={`w-full px-3.5 py-2.5 rounded-xl border text-sm text-slate-900 focus:outline-none focus:ring-2 ${
                errors.email
                  ? 'border-red-400 focus:ring-red-500'
                  : 'border-slate-200 focus:ring-[#3843FF]'
              }`}
            />
            {errors.email && (
              <p role="alert" className="text-xs text-red-600">
                {errors.email.message}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="register-password"
              className="block text-sm font-medium text-slate-900"
            >
              Parol (kamida 6 ta belgi)
            </label>
            <input
              id="register-password"
              type="password"
              autoComplete="new-password"
              placeholder="Kamida 6 ta belgi"
              {...register('password')}
              aria-invalid={Boolean(errors.password)}
              className={`w-full px-3.5 py-2.5 rounded-xl border text-sm text-slate-900 focus:outline-none focus:ring-2 ${
                errors.password
                  ? 'border-red-400 focus:ring-red-500'
                  : 'border-slate-200 focus:ring-[#3843FF]'
              }`}
            />
            {errors.password && (
              <p role="alert" className="text-xs text-red-600">
                {errors.password.message}
              </p>
            )}
          </div>

          <p className="text-xs text-slate-500 leading-relaxed">
            Ro‘yxatdan o‘tish orqali{' '}
            <Link to="/terms" className="text-[#3843FF] hover:underline">
              Foydalanish shartlari
            </Link>{' '}
            va{' '}
            <Link to="/privacy" className="text-[#3843FF] hover:underline">
              Maxfiylik siyosati
            </Link>
            ga rozilik bildirasiz.
          </p>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full px-4 py-2.5 rounded-xl bg-[#3843FF] text-white text-sm font-semibold hover:bg-[#2B35E0] transition-colors cursor-pointer disabled:opacity-60 min-h-[44px]"
          >
            {isSubmitting ? 'Yaratilmoqda...' : 'Hisob yaratish'}
          </button>
        </form>

        <p className="text-center text-sm text-slate-600 pt-3 border-t border-slate-100">
          Hisobingiz bormi?{' '}
          <Link
            to="/login"
            className="font-semibold text-[#3843FF] hover:underline"
          >
            Tizimga kirish
          </Link>
        </p>
      </div>

      <footer className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-slate-500">
        <Link to="/privacy" className="hover:text-slate-900 hover:underline">
          Maxfiylik siyosati
        </Link>
        <Link to="/terms" className="hover:text-slate-900 hover:underline">
          Foydalanish shartlari
        </Link>
        <Link to="/cookies" className="hover:text-slate-900 hover:underline">
          Cookie siyosati
        </Link>
        <button
          type="button"
          onClick={() => openCookieSettingsModal()}
          className="hover:text-slate-900 hover:underline cursor-pointer"
        >
          Cookie sozlamalari
        </button>
      </footer>
    </div>
  );
}
