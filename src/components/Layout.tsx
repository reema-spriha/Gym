import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  Bell,
  CalendarCheck,
  CreditCard,
  Dumbbell,
  LayoutDashboard,
  LogOut,
  Menu,
  ReceiptText,
  Settings,
  UserCog,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useGym } from '../context/GymContext';
import { AppRoute } from '../types/gym';
import { hasRouteAccess } from '../utils/permissions';
import { Avatar } from './ui/Avatar';
import { BrandLogo } from './ui/BrandLogo';

interface NavItem {
  id: AppRoute;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', shortLabel: 'Home', icon: LayoutDashboard },
  { id: 'members', label: 'Members', shortLabel: 'Members', icon: Users },
  { id: 'plans', label: 'Membership Plans', shortLabel: 'Plans', icon: ReceiptText },
  { id: 'attendance', label: 'Attendance', shortLabel: 'Check-In', icon: CalendarCheck },
  { id: 'payments', label: 'Payments', shortLabel: 'Payments', icon: CreditCard },
  { id: 'expenses', label: 'Expenses', shortLabel: 'Expenses', icon: Wallet },
  { id: 'staff', label: 'Staff', shortLabel: 'Staff', icon: UserCog },
  { id: 'trainers', label: 'Trainers', shortLabel: 'Trainers', icon: Dumbbell },
  { id: 'reports', label: 'Reports', shortLabel: 'Reports', icon: BarChart3 },
  { id: 'notifications', label: 'Notifications', shortLabel: 'Alerts', icon: Bell },
  { id: 'settings', label: 'Settings', shortLabel: 'Settings', icon: Settings },
];

export function Layout({ children }: { children: React.ReactNode }) {
  const { db, currentUser, activeRoute, setActiveRoute, navigateBack, canGoBack, logout } = useGym();
  const [moreOpen, setMoreOpen] = useState(false);

  const visibleItems = useMemo(() => {
    if (!currentUser) return [];
    return NAV_ITEMS.filter((item) => hasRouteAccess(currentUser.role, item.id));
  }, [currentUser]);

  const unreadCount = useMemo(
    () => db.notifications.filter((n) => !n.read).length,
    [db.notifications]
  );

  const currentNav = NAV_ITEMS.find((i) => i.id === activeRoute) ?? NAV_ITEMS[0];

  const primaryBottomIds: AppRoute[] = ['dashboard', 'members', 'attendance', 'payments'];
  const bottomItems = visibleItems.filter((item) => primaryBottomIds.includes(item.id)).slice(0, 4);

  const handleSelect = (route: AppRoute) => {
    setActiveRoute(route);
    setMoreOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#F4F4F6] dark:bg-[#0B0B0D] text-zinc-900 dark:text-zinc-100 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 lg:left-0 bg-white dark:bg-[#0F0F13] border-r border-black/8 dark:border-white/8 z-30">
        <div className="h-16 px-5 flex items-center border-b border-black/8 dark:border-white/8 shrink-0">
          <button
            type="button"
            onClick={() => handleSelect('dashboard')}
            className="focus:outline-none"
          >
            <BrandLogo logoUrl={db.gymSettings.logoUrl} gymName={db.gymSettings.gymName} size="sm" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-0.5" aria-label="Primary navigation">
          {visibleItems.map((item) => {
            const Icon = item.icon;
            const active = activeRoute === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`w-full min-h-[42px] px-3 py-2 rounded-xl flex items-center justify-between gap-2 text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#FF521B] text-white font-semibold'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/6'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon className="w-[18px] h-[18px] shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.id === 'notifications' && unreadCount > 0 && (
                  <span
                    className={`font-mono tabular-nums text-[11px] font-bold px-1.5 py-0.5 rounded-md ${
                      active ? 'bg-white/25 text-white' : 'bg-[#E11D48] text-white'
                    }`}
                  >
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-black/8 dark:border-white/8 shrink-0">
          {currentUser && (
            <div className="flex items-center justify-between gap-2.5 p-2 rounded-xl bg-black/4 dark:bg-white/4">
              <div className="flex items-center gap-2.5 min-w-0">
                <Avatar name={currentUser.name} src={currentUser.avatarUrl} size="sm" />
                <div className="min-w-0">
                  <p className="text-xs font-semibold truncate text-zinc-900 dark:text-white">
                    {currentUser.name}
                  </p>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400 capitalize truncate">
                    {currentUser.role}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={logout}
                className="min-w-[36px] min-h-[36px] rounded-lg flex items-center justify-center text-zinc-500 hover:text-[#E11D48] hover:bg-[#E11D48]/10 transition-colors shrink-0"
                title="Sign out"
                aria-label="Sign out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-64">
        {/* Top Header */}
        <header className="sticky top-0 z-20 h-14 lg:h-16 pt-safe bg-white/90 dark:bg-[#0B0B0D]/90 backdrop-blur-md border-b border-black/8 dark:border-white/8 px-3 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 min-w-0">
            {canGoBack && (
              <button
                type="button"
                onClick={navigateBack}
                className="lg:hidden min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-zinc-600 dark:text-zinc-300 hover:bg-black/5 dark:hover:bg-white/8 shrink-0"
                aria-label="Go back"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
            )}
            <div className="lg:hidden shrink-0">
              {!canGoBack && (
                <BrandLogo
                  logoUrl={db.gymSettings.logoUrl}
                  gymName={db.gymSettings.gymName}
                  size="sm"
                  showWordmark={false}
                />
              )}
            </div>
            <div className="min-w-0">
              <h1 className="font-display text-base sm:text-lg lg:text-xl font-bold tracking-tight truncate text-zinc-900 dark:text-white">
                {currentNav.label}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {currentUser && hasRouteAccess(currentUser.role, 'notifications') && (
              <button
                type="button"
                onClick={() => handleSelect('notifications')}
                className="relative min-w-[42px] min-h-[42px] rounded-xl flex items-center justify-center text-zinc-600 dark:text-zinc-300 hover:bg-black/5 dark:hover:bg-white/8 transition-colors"
                aria-label="Notifications"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-[#E11D48] text-white font-mono text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>
            )}
            <button
              type="button"
              onClick={() => handleSelect('members')}
              className="hidden sm:inline-flex min-h-[38px] px-3.5 rounded-xl bg-[#FF521B] hover:bg-[#E03E0D] text-white text-xs font-semibold items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              <Users className="w-3.5 h-3.5" />
              Members
            </button>
          </div>
        </header>

        {/* Scrollable Content */}
        <main className="flex-1 w-full max-w-[1440px] mx-auto px-3.5 sm:px-6 lg:px-8 py-5 pb-24 lg:pb-10">
          {children}
        </main>

        {/* Mobile Fixed Bottom Navigation Bar */}
        <nav
          className="lg:hidden fixed bottom-0 left-0 right-0 z-30 pb-safe bg-white/95 dark:bg-[#0F0F13]/95 backdrop-blur-md border-t border-black/10 dark:border-white/10"
          aria-label="Mobile navigation"
        >
          <div className="grid grid-cols-5 h-16">
            {bottomItems.map((item) => {
              const Icon = item.icon;
              const active = activeRoute === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  className={`flex flex-col items-center justify-center gap-1 min-h-[44px] transition-colors ${
                    active ? 'text-[#FF521B]' : 'text-zinc-500 dark:text-zinc-400'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  <span className="text-[10px] font-semibold tracking-tight whitespace-nowrap">
                    {item.shortLabel}
                  </span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setMoreOpen(true)}
              className={`flex flex-col items-center justify-center gap-1 min-h-[44px] transition-colors ${
                moreOpen || !primaryBottomIds.includes(activeRoute)
                  ? 'text-[#FF521B]'
                  : 'text-zinc-500 dark:text-zinc-400'
              }`}
            >
              <Menu className="w-5 h-5" />
              <span className="text-[10px] font-semibold tracking-tight whitespace-nowrap">More</span>
            </button>
          </div>
        </nav>
      </div>

      {/* Mobile "More" Bottom Sheet Drawer */}
      {moreOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex items-end" role="dialog" aria-modal="true">
          <button
            type="button"
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setMoreOpen(false)}
            aria-label="Close menu"
          />
          <div className="relative w-full bg-white dark:bg-[#131317] rounded-t-3xl border-t border-black/10 dark:border-white/10 pb-safe max-h-[82vh] flex flex-col animate-slide-up">
            <div className="flex justify-center pt-2.5 pb-1">
              <span className="w-10 h-1 rounded-full bg-zinc-300 dark:bg-zinc-700" />
            </div>
            <div className="px-5 py-3 flex items-center justify-between border-b border-black/8 dark:border-white/8">
              <BrandLogo logoUrl={db.gymSettings.logoUrl} gymName={db.gymSettings.gymName} size="sm" />
              <button
                type="button"
                onClick={() => setMoreOpen(false)}
                className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-zinc-500 dark:text-zinc-400"
                aria-label="Close menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 overflow-y-auto grid grid-cols-2 gap-2.5">
              {visibleItems.map((item) => {
                const Icon = item.icon;
                const active = activeRoute === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelect(item.id)}
                    className={`min-h-[52px] px-3.5 py-2.5 rounded-2xl border flex items-center gap-3 text-left transition-colors ${
                      active
                        ? 'bg-[#FF521B] border-[#FF521B] text-white'
                        : 'bg-zinc-50 dark:bg-[#1B1B21] border-black/6 dark:border-white/8 text-zinc-800 dark:text-zinc-100'
                    }`}
                  >
                    <Icon className="w-5 h-5 shrink-0" />
                    <span className="text-xs font-semibold truncate">{item.shortLabel === 'Home' ? 'Dashboard' : item.label}</span>
                  </button>
                );
              })}
            </div>
            {currentUser && (
              <div className="px-4 py-3 border-t border-black/8 dark:border-white/8 flex items-center justify-between">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Avatar name={currentUser.name} src={currentUser.avatarUrl} size="sm" />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold truncate">{currentUser.name}</p>
                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400 capitalize">{currentUser.role}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={logout}
                  className="min-h-[42px] px-4 rounded-xl bg-[#E11D48]/15 text-[#E11D48] text-xs font-semibold flex items-center gap-1.5"
                >
                  <LogOut className="w-4 h-4" />
                  Sign out
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
