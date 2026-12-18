import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ErrorBanner } from '../components/ErrorBanner';
import { useAuth } from '../hooks/useAuth';
import { openCookieSettingsModal, trackEvent } from '../lib/analytics';
import { loginFormSchema, type LoginFormValues } from '../lib/schemas';

export function LoginPage() {
  const { isAuthenticated, isAuthLoading, login, loginDemo } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [serverError, setServerError] = useState<string | null>(null);
  const [demoLoading, setDemoLoading] = useState(false);

  const fromPath =
    (location.state as { from?: string } | null)?.from || '/';

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginFormSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  if (!isAuthLoading && isAuthenticated) {
    return <Navigate to={fromPath} replace />;
  }

  const onSubmit = async (values: LoginFormValues) => {
    setServerError(null);
    try {
      await login(values);
      trackEvent('login', { method: 'email' });
      navigate(fromPath, { replace: true });
    } catch (err) {
      setServerError(
        err instanceof Error ? err.message : 'Kirishda xatolik yuz berdi'
      );
    }
  };

  const handleDemoLogin = async () => {
    setServerError(null);
    setDemoLoading(true);
    try {
      await loginDemo();
      trackEvent('login', { method: 'demo' });
      navigate(fromPath, { replace: true });
    } catch (err) {
      setServerError(
        err instanceof Error
          ? err.message
          : 'Demo hisobga kirishda xatolik yuz berdi'
      );
    } finally {
      setDemoLoading(false);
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
            Hisobga kirish
          </h1>
          <p className="text-sm text-slate-500">
            Kundalik odatlaringiz va rivojlanish statistikangizni davom ettiring.
          </p>
        </div>

        {serverError && <ErrorBanner message={serverError} />}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <div className="space-y-1.5">
            <label
              htmlFor="login-email"
              className="block text-sm font-medium text-slate-900"
            >
              Email manzili
            </label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              placeholder="talaba@odatflow.uz"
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
              htmlFor="login-password"
              className="block text-sm font-medium text-slate-900"
            >
              Parol
            </label>
            <input
              id="login-password"
              type="password"
              autoComplete="current-password"
              placeholder="••••••••"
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

          <button
            type="submit"
            disabled={isSubmitting || demoLoading}
            className="w-full px-4 py-2.5 rounded-xl bg-[#3843FF] text-white text-sm font-semibold hover:bg-[#2B35E0] transition-colors cursor-pointer disabled:opacity-60 min-h-[44px]"
          >
            {isSubmitting ? 'Kirilmoqda...' : 'Kirish'}
          </button>
        </form>

        <div className="pt-3 border-t border-slate-100 space-y-3">
          <button
            type="button"
            disabled={isSubmitting || demoLoading}
            onClick={() => void handleDemoLogin()}
            className="w-full px-4 py-2.5 rounded-xl border border-[#3843FF]/25 bg-[#EEF0FF]/60 text-[#3843FF] text-sm font-semibold hover:bg-[#EEF0FF] transition-colors cursor-pointer disabled:opacity-60 min-h-[44px]"
          >
            {demoLoading
              ? 'Demo sessiya ochilmoqda...'
              : 'Demo hisob bilan kirish (talaba@odatflow.uz)'}
          </button>

          <p className="text-center text-sm text-slate-600">
            Hali hisobingiz yo‘qmi?{' '}
            <Link
              to="/register"
              className="font-semibold text-[#3843FF] hover:underline"
            >
              Ro‘yxatdan o‘tish
            </Link>
          </p>
        </div>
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
