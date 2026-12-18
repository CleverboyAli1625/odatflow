import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <div className="min-h-screen bg-[#F6F9FF] flex flex-col items-center justify-center px-4 py-12 gap-6">
      <div className="bg-white border border-slate-200/80 rounded-2xl p-8 sm:p-10 max-w-md w-full text-center space-y-4 shadow-sm">
        <p className="font-mono tabular-nums text-5xl font-bold text-[#3843FF]">
          404
        </p>
        <h1 className="font-display text-xl font-bold text-slate-900">
          Sahifa topilmadi
        </h1>
        <p className="text-sm text-slate-600">
          Siz qidirayotgan manzil mavjud emas yoki ko‘chirilgan bo‘lishi mumkin.
        </p>
        <div className="pt-2">
          <Link
            to="/"
            className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-[#3843FF] text-white text-sm font-semibold hover:bg-[#2B35E0] transition-colors whitespace-nowrap"
          >
            Bosh sahifaga qaytish
          </Link>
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
      </footer>
    </div>
  );
}
