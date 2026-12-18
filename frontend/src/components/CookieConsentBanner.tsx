import { useEffect, useState } from 'react';
import { Cookie, ShieldCheck, SlidersHorizontal, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  getStoredCookieConsent,
  OPEN_COOKIE_SETTINGS_EVENT,
  saveCookieConsent,
} from '../lib/analytics';

export function CookieConsentBanner() {
  const [visible, setVisible] = useState<boolean>(() => {
    return getStoredCookieConsent() === null;
  });
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [analyticsEnabled, setAnalyticsEnabled] = useState<boolean>(() => {
    return getStoredCookieConsent()?.analytics ?? false;
  });

  useEffect(() => {
    const handler = () => {
      const current = getStoredCookieConsent();
      setAnalyticsEnabled(current?.analytics ?? false);
      setSettingsOpen(true);
      setVisible(false);
    };
    window.addEventListener(OPEN_COOKIE_SETTINGS_EVENT, handler);
    return () => window.removeEventListener(OPEN_COOKIE_SETTINGS_EVENT, handler);
  }, []);

  const handleAcceptAll = () => {
    saveCookieConsent(true);
    setAnalyticsEnabled(true);
    setVisible(false);
    setSettingsOpen(false);
  };

  const handleRejectAnalytics = () => {
    saveCookieConsent(false);
    setAnalyticsEnabled(false);
    setVisible(false);
    setSettingsOpen(false);
  };

  const handleSaveCustom = () => {
    saveCookieConsent(analyticsEnabled);
    setVisible(false);
    setSettingsOpen(false);
  };

  return (
    <>
      {visible && !settingsOpen && (
        <aside
          aria-label="Cookie roziligi"
          className="fixed bottom-20 md:bottom-5 right-4 left-4 md:left-auto md:max-w-md z-40 bg-white border border-slate-200 rounded-2xl shadow-lg shadow-slate-900/8 p-4 sm:p-5 space-y-3"
        >
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#EEF0FF] text-[#3843FF] flex items-center justify-center shrink-0">
              <Cookie className="w-4 h-4" aria-hidden="true" />
            </div>
            <div className="space-y-1 min-w-0">
              <p className="font-display text-sm font-semibold text-slate-900">
                Cookie va maxfiylik sozlamalari
              </p>
              <p className="text-xs text-slate-600 leading-relaxed">
                Tizimga kirish xavfsizligi uchun zaruriy cookie ishlatiladi.
                Tahliliy cookie’lar (Google Analytics 4 / Tag Manager) faqat
                roziligingiz bilan yoqiladi.{' '}
                <Link
                  to="/cookies"
                  className="text-[#3843FF] font-medium hover:underline"
                >
                  Batafsil
                </Link>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Sozlash</span>
            </button>
            <button
              type="button"
              onClick={handleRejectAnalytics}
              className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
            >
              Faqat zaruriylari
            </button>
            <button
              type="button"
              onClick={handleAcceptAll}
              className="px-3.5 py-2 rounded-xl bg-[#3843FF] text-white text-xs font-medium hover:bg-[#2B35E0] transition-colors cursor-pointer whitespace-nowrap"
            >
              Barchasini qabul qilish
            </button>
          </div>
        </aside>
      )}

      {settingsOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-[1px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cookie-modal-title"
        >
          <div className="bg-white border border-slate-200 rounded-2xl max-w-lg w-full p-6 space-y-5 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#EEF0FF] text-[#3843FF] flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                </div>
                <div>
                  <h2
                    id="cookie-modal-title"
                    className="font-display text-lg font-semibold text-slate-900"
                  >
                    Cookie sozlamalari
                  </h2>
                  <p className="text-xs text-slate-500">
                    Qaysi toifadagi cookie fayllarga ruxsat berishni tanlang
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                aria-label="Oynani yopish"
                className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="space-y-3">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-start justify-between gap-4">
                <div className="space-y-0.5">
                  <p className="text-sm font-semibold text-slate-900">
                    Zaruriy cookie va sessiya
                  </p>
                  <p className="text-xs text-slate-600">
                    Tizimga kirish (`odatflow_refresh` HttpOnly cookie) va
                    xavfsizlik uchun doimo faol.
                  </p>
                </div>
                <span className="text-xs font-medium text-emerald-700 whitespace-nowrap pt-0.5">
                  Doim faol
                </span>
              </div>

              <label className="p-4 rounded-xl bg-white border border-slate-200 flex items-start justify-between gap-4 cursor-pointer hover:border-slate-300">
                <div className="space-y-0.5">
                  <span className="block text-sm font-semibold text-slate-900">
                    Tahliliy cookie’lar (GA4 & Google Tag Manager)
                  </span>
                  <span className="block text-xs text-slate-600">
                    Ilovadan foydalanish statistikasini anonim tarzda o‘lchash
                    va sifatni yaxshilash uchun ishlatiladi.
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={analyticsEnabled}
                  onChange={(e) => setAnalyticsEnabled(e.target.checked)}
                  className="mt-1 w-4 h-4 rounded border-slate-300 text-[#3843FF] focus:ring-[#3843FF]"
                />
              </label>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
              <Link
                to="/cookies"
                onClick={() => setSettingsOpen(false)}
                className="text-xs font-medium text-[#3843FF] hover:underline"
              >
                Cookie siyosatini o‘qish
              </Link>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleRejectAnalytics}
                  className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
                >
                  Rad etish
                </button>
                <button
                  type="button"
                  onClick={handleSaveCustom}
                  className="px-4 py-2 rounded-xl bg-[#3843FF] text-white text-xs font-medium hover:bg-[#2B35E0] cursor-pointer whitespace-nowrap"
                >
                  Tanlovni saqlash
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
