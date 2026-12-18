import { ArrowLeft, Cookie, FileText, ShieldCheck, SlidersHorizontal } from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  getAnalyticsConfigSummary,
  getStoredCookieConsent,
  openCookieSettingsModal,
} from '../lib/analytics';

export type LegalDocKind = 'privacy' | 'terms' | 'cookies';

const LEGAL_META: Record<
  LegalDocKind,
  {
    title: string;
    subtitle: string;
    updated: string;
    icon: typeof ShieldCheck;
  }
> = {
  privacy: {
    title: 'Maxfiylik siyosati',
    subtitle: 'Shaxsiy maʼlumotlarni yig‘ish, saqlash va himoya qilish tartibi',
    updated: '2026-yil, 27-noyabr',
    icon: ShieldCheck,
  },
  terms: {
    title: 'Foydalanish shartlari',
    subtitle: 'OdatFlow xizmatidan foydalanish qoidalari va majburiyatlar',
    updated: '2026-yil, 27-noyabr',
    icon: FileText,
  },
  cookies: {
    title: 'Cookie siyosati',
    subtitle: 'Zaruriy sessiya cookie’lari hamda Google Analytics 4 / Tag Manager',
    updated: '2026-yil, 27-noyabr',
    icon: Cookie,
  },
};

export function LegalPage({ kind }: { kind: LegalDocKind }) {
  const meta = LEGAL_META[kind];
  const Icon = meta.icon;
  const consent = getStoredCookieConsent();
  const analyticsConfig = getAnalyticsConfigSummary();

  return (
    <div className="min-h-screen bg-[#F6F9FF] text-slate-900 flex flex-col">
      <header className="bg-white/95 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link
            to="/"
            className="inline-flex items-center gap-2.5 font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            <span className="w-8 h-8 rounded-xl bg-[#3843FF] text-white inline-flex items-center justify-center text-sm font-bold">
              O
            </span>
            <span>OdatFlow</span>
          </Link>

          <nav
            aria-label="Huquqiy hujjatlar"
            className="flex items-center gap-4 text-xs sm:text-sm font-medium"
          >
            <Link
              to="/privacy"
              className={`whitespace-nowrap ${
                kind === 'privacy'
                  ? 'text-[#3843FF] font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Maxfiylik
            </Link>
            <Link
              to="/terms"
              className={`whitespace-nowrap ${
                kind === 'terms'
                  ? 'text-[#3843FF] font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Shartlar
            </Link>
            <Link
              to="/cookies"
              className={`whitespace-nowrap ${
                kind === 'cookies'
                  ? 'text-[#3843FF] font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Cookie
            </Link>
          </nav>
        </div>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Ilovaga qaytish</span>
        </Link>

        <article className="bg-white border border-slate-200/90 rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="flex items-start gap-3.5 pb-5 border-b border-slate-100">
            <div className="w-11 h-11 rounded-2xl bg-[#EEF0FF] text-[#3843FF] flex items-center justify-center shrink-0">
              <Icon className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 text-balance">
                {meta.title}
              </h1>
              <p className="text-sm text-slate-600 mt-1">{meta.subtitle}</p>
              <p className="text-xs text-slate-500 mt-2 font-mono tabular-nums">
                Oxirgi yangilanish: {meta.updated}
              </p>
            </div>
          </div>

          {kind === 'privacy' && (
            <div className="space-y-5 text-sm text-slate-700 leading-relaxed">
              <section className="space-y-2">
                <h2 className="font-display text-base font-semibold text-slate-900">
                  1. Qanday maʼlumotlarni yig‘amiz
                </h2>
                <p>
                  OdatFlow hisobingizni yaratish va kundalik odatlarni kuzatish
                  uchun quyidagi maʼlumotlarni qayta ishlaydi: ismingiz, elektron
                  pochta manzilingiz, parolingizning xeshlangan ko‘rinishi (
                  <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">
                    bcrypt
                  </code>
                  ), siz kiritgan odat nomlari, check-in sanalari (
                  <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">
                    Asia/Tashkent
                  </code>
                  ), kayfiyat baholari (1–5) va ixtiyoriy izohlar.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-base font-semibold text-slate-900">
                  2. Maʼlumotlardan foydalanish maqsadi
                </h2>
                <p>
                  Maʼlumotlar faqat ilovaning asosiy funksiyalarini taʼminlash
                  (kunlik progress, streak hisob-kitobi, statistika, eslatmalar),
                  hisobingiz xavfsizligini saqlash va roziligingiz bo‘lgan taqdirda
                  tashriflar statistikasi (Google Analytics 4) orqali xizmat
                  sifatini yaxshilash uchun ishlatiladi.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-base font-semibold text-slate-900">
                  3. Maʼlumotlarni himoyalash va saqlash
                </h2>
                <p>
                  Parollar ochiq ko‘rinishda saqlanmaydi; sessiya tokenlari (
                  <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">
                    odatflow_refresh
                  </code>
                  ){' '}
                  <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">
                    HttpOnly
                  </code>{' '}
                  cookie orqali himoyalanadi va har bir foydalanuvchi faqat o‘z
                  odatlariga kira oladi. Maʼlumotlar uchinchi shaxslarga
                  sotilmaydi va ijaraga berilmaydi.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-base font-semibold text-slate-900">
                  4. Foydalanuvchi huquqlari va bog‘lanish
                </h2>
                <p>
                  Siz istalgan vaqtda Profil sahifasidan maʼlumotlaringizni
                  yangilashingiz, odatlaringizni o‘chirishingiz yoki cookie
                  roziligini o‘zgartirishingiz mumkin. Savollar uchun:{' '}
                  <span className="font-medium text-slate-900">
                    support@odatflow.uz
                  </span>
                </p>
              </section>
            </div>
          )}

          {kind === 'terms' && (
            <div className="space-y-5 text-sm text-slate-700 leading-relaxed">
              <section className="space-y-2">
                <h2 className="font-display text-base font-semibold text-slate-900">
                  1. Xizmatdan foydalanish shartlari
                </h2>
                <p>
                  OdatFlow shaxsiy odatlar va kunlik intizomni kuzatish uchun
                  mo‘ljallangan veb va mobil platformadir. Ilovadan ro‘yxatdan o‘tib
                  foydalanish orqali siz ushbu shartlarga rozilik bildirasiz.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-base font-semibold text-slate-900">
                  2. Hisob xavfsizligi
                </h2>
                <p>
                  Foydalanuvchi o‘z elektron pochtasi va parolini sir saqlashga
                  masʼuldir. Tizim xavfsizligini buzishga urinish, avtomatlashtirilgan
                  zararli so‘rovlar yuborish yoki boshqa foydalanuvchilar
                  maʼlumotlariga ruxsatsiz kirishga harakat qilish taqiqlanadi.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-base font-semibold text-slate-900">
                  3. Tibbiy yoki professional maslahat emas
                </h2>
                <p>
                  OdatFlow ichidagi statistika, eslatmalar va kunlik tahlillar
                  axborot va motivatsiya maqsadida taqdim etiladi hamda tibbiy,
                  psixologik yoki moliyaviy maslahat o‘rnini bosmaydi.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-base font-semibold text-slate-900">
                  4. Xizmat o‘zgarishlari
                </h2>
                <p>
                  Platforma funksionalligi va ushbu foydalanish shartlari
                  yangilanishi mumkin. Muhim o‘zgarishlar ushbu sahifada eʼlon
                  qilinadi.
                </p>
              </section>
            </div>
          )}

          {kind === 'cookies' && (
            <div className="space-y-5 text-sm text-slate-700 leading-relaxed">
              <section className="space-y-2">
                <h2 className="font-display text-base font-semibold text-slate-900">
                  1. Cookie nima va nega ishlatiladi?
                </h2>
                <p>
                  Cookie — bu brauzeringizda saqlanadigan kichik xizmat fayli
                  bo‘lib, tizimga kirgan holatingizni eslab qolish va xizmat
                  sifatini tahlil qilish uchun qo‘llaniladi.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-base font-semibold text-slate-900">
                  2. Cookie toifalari
                </h2>
                <div className="overflow-x-auto border border-slate-200 rounded-xl">
                  <table className="w-full text-left text-xs sm:text-sm">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                      <tr>
                        <th className="py-2.5 px-4 font-medium">Nomi / Turi</th>
                        <th className="py-2.5 px-4 font-medium">Maqsadi</th>
                        <th className="py-2.5 px-4 font-medium">Holati</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      <tr>
                        <td className="py-2.5 px-4 font-mono text-slate-900">
                          odatflow_refresh
                        </td>
                        <td className="py-2.5 px-4">
                          Sessiyani xavfsiz yangilash (HttpOnly)
                        </td>
                        <td className="py-2.5 px-4 text-emerald-700 font-medium">
                          Zaruriy (doim faol)
                        </td>
                      </tr>
                      <tr>
                        <td className="py-2.5 px-4 font-mono text-slate-900">
                          odatflow_cookie_consent_v1
                        </td>
                        <td className="py-2.5 px-4">
                          Cookie roziligi tanlovingizni saqlash (
                          <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">
                            localStorage
                          </code>
                          )
                        </td>
                        <td className="py-2.5 px-4 text-emerald-700 font-medium">
                          Zaruriy
                        </td>
                      </tr>
                      <tr>
                        <td className="py-2.5 px-4 font-mono text-slate-900">
                          GA4 / Google Tag Manager
                        </td>
                        <td className="py-2.5 px-4">
                          Sahifa ko‘rishlari va anonim foydalanish tahlili
                          (Consent Mode v2)
                        </td>
                        <td className="py-2.5 px-4 font-medium text-slate-700">
                          {consent?.analytics ? 'Ruxsat berilgan' : 'Faqat rozilik bilan'}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </section>

              <section className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <p className="font-semibold text-slate-900 text-sm">
                    Joriy tanlov:{' '}
                    {consent === null
                      ? 'Hali tanlanmagan (tahlil o‘chirilgan)'
                      : consent.analytics
                      ? 'Zaruriy + Tahliliy (GA4/GTM yoqilgan)'
                      : 'Faqat zaruriy cookie’lar'}
                  </p>
                  <p className="text-xs text-slate-500">
                    GTM: {analyticsConfig.gtmConfigured ? 'sozlangan' : 'muhit o‘zgaruvchisi orqali ulanadi'} · GA4:{' '}
                    {analyticsConfig.ga4Configured ? 'sozlangan' : 'muhit o‘zgaruvchisi orqali ulanadi'}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={openCookieSettingsModal}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#3843FF] text-white text-xs sm:text-sm font-medium hover:bg-[#2B35E0] cursor-pointer whitespace-nowrap"
                >
                  <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
                  <span>Cookie sozlamalarini o‘zgartirish</span>
                </button>
              </section>
            </div>
          )}
        </article>
      </main>
    </div>
  );
}
