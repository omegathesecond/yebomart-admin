import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard,
  Barcode,
  Store,
  Users,
  CreditCard,
  Settings,
  LogOut,
  Menu,
  X,
  ChevronDown,
} from 'lucide-react';
import clsx from 'clsx';
import YeboLogo from './YeboLogo';

const navigation = [
  { name: 'Dashboard', href: '/', icon: LayoutDashboard },
  { name: 'Shops', href: '/shops', icon: Store },
  { name: 'Users', href: '/users', icon: Users },
  { name: 'Shop Status', href: '/subscriptions', icon: CreditCard },
  { name: 'Barcode catalogue', href: '/catalogue', icon: Barcode },
  { name: 'Settings', href: '/settings', icon: Settings },
];

export default function Layout({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-cream">
      {/* Mobile sidebar backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-ink/55 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={clsx(
          'on-ink fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-ink transition-transform duration-200 ease-in-out lg:translate-x-0',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-line-ink px-4">
          <Link to="/" className="rounded-sharp">
            <YeboLogo suffix="Mart" chip="Admin" onDark />
          </Link>
          <button
            onClick={() => setSidebarOpen(false)}
            aria-label="Close the menu"
            className="grid h-10 w-10 place-items-center text-mist transition-colors hover:text-cream lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="px-4 pb-2 pt-5">
          <span className="eyebrow">Manage</span>
        </div>
        <nav className="flex flex-col px-3">
          {[...navigation,...(user?.role==='SUPER_ADMIN'?[{name:'Product team',href:'/product-team',icon:Users}]:[]),...(['ADMIN','SUPER_ADMIN'].includes(user?.role||'')?[{name:'Phone capture',href:'/capture',icon:Barcode}]:[])].map((item) => {
            const isActive = location.pathname === item.href ||
              (item.href !== '/' && location.pathname.startsWith(item.href));
            return (
              <Link
                key={item.name}
                to={item.href}
                onClick={() => setSidebarOpen(false)}
                className={clsx(
                  'flex items-center gap-3 border-l-2 px-3 py-2.5 text-[13.5px] transition-colors',
                  isActive
                    ? 'border-brand bg-ink-2 font-medium text-cream'
                    : 'border-transparent text-mist hover:bg-cream/5 hover:text-cream'
                )}
              >
                <item.icon className={clsx('h-[17px] w-[17px]', isActive && 'text-brand-hot')} />
                {item.name}
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto border-t border-line-ink p-4">
          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-sharp px-3 py-2.5 text-[13.5px] text-mist transition-colors hover:bg-cream/5 hover:text-cream"
          >
            <LogOut className="h-[17px] w-[17px]" />
            Sign out
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div className="lg:pl-64">
        {/* Top header */}
        <header className="sticky top-0 z-30 h-16 border-b border-line bg-cream">
          <div className="flex items-center justify-between h-full px-4">
            <button
              onClick={() => setSidebarOpen(true)}
              aria-label="Open the menu"
              className="grid h-10 w-10 place-items-center text-mute transition-colors hover:text-ink lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="flex-1 lg:flex-none" />

            {/* User menu */}
            <div className="relative">
              <button
                onClick={() => setUserMenuOpen(!userMenuOpen)}
                className="flex items-center gap-2 px-3 py-2 rounded-sharp hover:bg-shade transition-colors"
              >
                <div className="grid h-8 w-8 place-items-center rounded-full bg-brand">
                  <span className="text-[13px] font-semibold text-ink">
                    {user?.name?.charAt(0) || 'A'}
                  </span>
                </div>
                <span className="hidden sm:block text-sm font-medium text-ink">
                  {user?.name || 'Admin'}
                </span>
                <ChevronDown className="w-4 h-4 text-mute" />
              </button>

              {userMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setUserMenuOpen(false)}
                  />
                  <div className="absolute right-0 z-50 mt-2 w-52 rounded-sharp border border-line-strong bg-cream shadow-[0_1px_2px_rgba(26,24,20,0.04),0_10px_30px_-12px_rgba(26,24,20,0.18)]">
                    <div className="px-4 py-3 border-b border-line">
                      <p className="text-sm font-medium text-ink">{user?.name}</p>
                      <p className="m text-[11px] text-mute">{user?.email}</p>
                    </div>
                    <div className="p-2">
                      <Link
                        to="/settings"
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center gap-2 px-3 py-2 text-sm text-body rounded-sharp hover:bg-sand"
                      >
                        <Settings className="w-4 h-4" />
                        Settings
                      </Link>
                      <button
                        onClick={handleLogout}
                        className="flex items-center gap-2 w-full px-3 py-2 text-sm text-body rounded-sharp hover:bg-sand"
                      >
                        <LogOut className="w-4 h-4" />
                        Sign Out
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="p-4 lg:p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
