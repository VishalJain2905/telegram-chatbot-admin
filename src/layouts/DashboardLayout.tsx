import { NavLink, Outlet } from 'react-router-dom';
import {
  Activity,
  Bot,
  Database,
  FlaskConical,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  Settings2,
  Smartphone,
  Sun,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';

const links = [
  { to: '/', label: 'Overview', icon: LayoutDashboard },
  { to: '/knowledge', label: 'Knowledge', icon: Database },
  { to: '/chats', label: 'Chats', icon: MessageSquare },
  { to: '/ai', label: 'AI Config', icon: Settings2 },
  { to: '/analytics', label: 'Analytics', icon: Activity },
  { to: '/playground', label: 'Playground', icon: FlaskConical },
  { to: '/personal-telegram', label: 'Personal Telegram', icon: Smartphone },
];

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const { dark, toggle } = useTheme();
  const [open, setOpen] = useState(false);

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[260px_1fr]">
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-[260px] transform border-r border-ink-200/70 bg-white/95 p-5 transition dark:border-ink-700 dark:bg-ink-950/95 lg:static lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="mb-8 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-brand-600 text-white">
              <Bot size={20} />
            </div>
            <div>
              <div className="font-display text-lg font-semibold text-ink-900 dark:text-white">
                Knowledge Bot
              </div>
              <div className="text-xs text-ink-500">Admin Console</div>
            </div>
          </div>
          <button className="lg:hidden" onClick={() => setOpen(false)}>
            <X size={18} />
          </button>
        </div>

        <nav className="space-y-1">
          {links.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                  isActive
                    ? 'bg-brand-50 text-brand-800 dark:bg-brand-900/40 dark:text-brand-200'
                    : 'text-ink-600 hover:bg-ink-100 dark:text-ink-300 dark:hover:bg-ink-800'
                }`
              }
            >
              <Icon size={18} />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="absolute bottom-5 left-5 right-5 space-y-3">
          <div className="rounded-xl border border-ink-200 p-3 text-sm dark:border-ink-700">
            <div className="font-medium dark:text-white">{user?.name}</div>
            <div className="text-ink-500">{user?.email}</div>
          </div>
          <button className="btn-secondary w-full" onClick={logout}>
            <LogOut size={16} /> Sign out
          </button>
        </div>
      </aside>

      {open && (
        <div
          className="fixed inset-0 z-30 bg-black/30 lg:hidden"
          onClick={() => setOpen(false)}
        />
      )}

      <div className="min-w-0">
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-ink-200/70 bg-white/80 px-4 py-3 backdrop-blur dark:border-ink-700 dark:bg-ink-950/80 lg:px-8">
          <button className="btn-secondary lg:hidden" onClick={() => setOpen(true)}>
            <Menu size={18} />
          </button>
          <div className="hidden text-sm text-ink-500 lg:block">
            Manage knowledge, conversations, and AI behavior
          </div>
          <button className="btn-secondary" onClick={toggle}>
            {dark ? <Sun size={16} /> : <Moon size={16} />}
            {dark ? 'Light' : 'Dark'}
          </button>
        </header>
        <main className="px-4 py-6 lg:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
