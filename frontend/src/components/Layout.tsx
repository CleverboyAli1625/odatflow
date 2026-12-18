import type { ReactNode } from 'react';
import { Link, NavLink } from 'react-router-dom';
import {
  BarChart3,
  Bell,
  Compass,
  Home,
  Plus,
  User,
} from 'lucide-react';
import { openCookieSettingsModal } from '../lib/analytics';

interface LayoutProps {
  children: ReactNode;
  unreadReminders?: number;
}

export function Layout({ children, unreadReminders = 0 }: LayoutProps) {
  const navItems = [
    { to: '/', label: 'Bugun', icon: Home, end: true },
    { to: '/habits', label: 'Odatlar', icon: Compass, end: false },
    { to: '/stats', label: 'Statistika', icon: BarChart3, end: false },
    {
      to: '/reminders',
      label:
        unreadReminders > 0 ? `Eslatmalar (${unreadReminders})` : 'Eslatmalar',
      icon: Bell,
      end: false,
    },
    { to: '/profile', label: 'Profil', icon: User, end: false },
  ];

  return (
    <div className="min-h-screen bg-[#F6F9FF] text-slate-900 flex flex-col">
      {/* Yuqori navigatsiya paneli — 3 zonali aniq tuzilma */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-4 sm:gap-8">
          <Link
            to="/"
            className="inline-flex items-center gap-2.5 font-display text-lg sm:text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3843FF] rounded-lg"
          >
            <span className="w-8 h-8 rounded-xl bg-[#3843FF] text-white inline-flex items-center justify-center text-sm font-bold shadow-xs shadow-[#3843FF]/25">
              O
            </span>
            <span>OdatFlow</span>
          </Link>

          <nav
            aria-label="Asosiy menyu"
            className="hidden md:flex items-center gap-6"
          >
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `py-1.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 border-b-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3843FF] ${
                    isActive
                      ? 'text-[#3843FF] border-[#3843FF]'
                      : 'text-slate-600 border-transparent hover:text-slate-900'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <Link
              to="/reminders"
              aria-label={`Eslatmalar (${unreadReminders} ta o‘qilmagan)`}
              className="md:hidden relative w-10 h-10 rounded-xl border border-slate-200 bg-white text-slate-700 inline-flex items-center justify-center hover:bg-slate-50"
            >
              <Bell className="w-4 h-4" aria-hidden="true" />
              {unreadReminders > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#E11D48] text-white text-[10px] font-mono tabular-nums font-semibold flex items-center justify-center">
                  {unreadReminders > 9 ? '9+' : unreadReminders}
                </span>
              )}
            </Link>

            <Link
              to="/habits/new"
              className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#3843FF] text-white text-xs sm:text-sm font-medium hover:bg-[#2B35E0] transition-colors whitespace-nowrap shrink-0 shadow-xs shadow-[#3843FF]/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3843FF]"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Yangi odat</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {children}
      </main>

      {/* Sokit huquqiy footer */}
      <footer className="border-t border-slate-200/80 bg-white/70 pb-20 md:pb-6">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <span>© {new Date().getFullYear()} OdatFlow — Kundalik odatlar platformasi</span>
          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
            <Link to="/privacy" className="hover:text-slate-900 transition-colors">
              Maxfiylik siyosati
            </Link>
            <Link to="/terms" className="hover:text-slate-900 transition-colors">
              Foydalanish shartlari
            </Link>
            <Link to="/cookies" className="hover:text-slate-900 transition-colors">
              Cookie siyosati
            </Link>
            <button
              type="button"
              onClick={openCookieSettingsModal}
              className="hover:text-slate-900 transition-colors cursor-pointer"
            >
              Cookie sozlamalari
            </button>
          </div>
        </div>
      </footer>

      {/* Mobil pastki navigatsiya (Routiner uslubida, markaziy + tugmasi bilan) */}
      <nav
        aria-label="Mobil pastki menyu"
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200/90 px-2 h-16 grid grid-cols-5 items-center"
      >
        <NavLink
          to="/"
          end
          className={({ isActive }) =>
            `flex flex-col items-center justify-center gap-0.5 py-1 text-[11px] font-medium ${
              isActive ? 'text-[#3843FF]' : 'text-slate-500'
            }`
          }
        >
          <Home className="w-5 h-5" aria-hidden="true" />
          <span>Bugun</span>
        </NavLink>

        <NavLink
          to="/habits"
          className={({ isActive }) =>
            `flex flex-col items-center justify-center gap-0.5 py-1 text-[11px] font-medium ${
              isActive ? 'text-[#3843FF]' : 'text-slate-500'
            }`
          }
        >
          <Compass className="w-5 h-5" aria-hidden="true" />
          <span>Odatlar</span>
        </NavLink>

        <div className="flex items-center justify-center">
          <Link
            to="/habits/new"
            aria-label="Yangi odat qo‘shish"
            className="w-11 h-11 rounded-full bg-[#3843FF] text-white flex items-center justify-center shadow-md shadow-[#3843FF]/30 hover:bg-[#2B35E0] transition-transform active:scale-95"
          >
            <Plus className="w-5 h-5" aria-hidden="true" />
          </Link>
        </div>

        <NavLink
          to="/stats"
          className={({ isActive }) =>
            `flex flex-col items-center justify-center gap-0.5 py-1 text-[11px] font-medium ${
              isActive ? 'text-[#3843FF]' : 'text-slate-500'
            }`
          }
        >
          <BarChart3 className="w-5 h-5" aria-hidden="true" />
          <span>Statistika</span>
        </NavLink>

        <NavLink
          to="/profile"
          className={({ isActive }) =>
            `flex flex-col items-center justify-center gap-0.5 py-1 text-[11px] font-medium ${
              isActive ? 'text-[#3843FF]' : 'text-slate-500'
            }`
          }
        >
          <User className="w-5 h-5" aria-hidden="true" />
          <span>Profil</span>
        </NavLink>
      </nav>
    </div>
  );
}
