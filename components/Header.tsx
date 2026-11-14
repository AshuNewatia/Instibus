'use client';

import { useRouter } from 'next/navigation';
import Link from 'next/link';
import ThemeToggle from './ThemeToggle';
import type { Passenger, PassengerTab } from '@/types/transit';
import {
  Bus,
  CalendarDays,
  LogOut,
  Route,
  Ticket,
  UserCircle,
} from 'lucide-react';

interface HeaderProps {
  activeTab: PassengerTab;
  setActiveTab: (tab: PassengerTab) => void;
  user?: Passenger;
  onOpenAllSchedules: () => void;
}

export default function Header({
  activeTab,
  setActiveTab,
  user,
  onOpenAllSchedules,
}: HeaderProps) {
  const router = useRouter();

  const signOut = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.replace('/login');
    router.refresh();
  };

  const navItems = [
    { id: 'book', label: 'Book Trip', icon: Route },
    { id: 'dashboard', label: 'My Bookings', icon: Ticket },
    { id: 'requests', label: 'Trip Requests', icon: Bus },
  ] as const;

  return (
    <header className="transit-header sticky top-0 z-40 border-b border-line bg-surface">
      {/* Top strip */}
      <div className="flex justify-between bg-surface px-4 py-1 text-label font-medium tracking-wider text-accent sm:px-6 sm:text-sm">
        <span>CAMPUS TRANSIT &amp; LOGISTICS SERVICES</span>

        <span className="hidden sm:inline">
          IIT INDORE STUDENT PORTAL
        </span>
      </div>

      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        {/* Logo */}
        <button
          onClick={() => setActiveTab('book')}
          className="flex items-center gap-3 text-left"
          aria-label="InstiBus home"
        >
          <span className="brand-mark">
            <Bus className="h-6 w-6" />
          </span>

          <span>
            <span className="block text-lg font-medium leading-tight tracking-tight text-ink">
              INSTIBUS TRANSIT
            </span>

            <span className="block text-label font-medium uppercase tracking-wide text-muted">
              IIT Indore campus transport
            </span>
          </span>
        </button>

        {/* Header actions */}
        <div className="flex items-center gap-2 sm:gap-3">
          <ThemeToggle />
          {user?.is_admin && <Link href="/admin" className="rounded-control border border-accent px-3 py-2 text-sm font-medium text-accent hover:bg-surface">Admin portal</Link>}
          <button
            onClick={onOpenAllSchedules}
            className="hidden items-center gap-1.5 rounded-control border border-line-strong bg-surface px-3 py-2 text-sm font-medium text-accent transition hover:bg-subtle sm:flex"
          >
            <CalendarDays className="h-4 w-4" />
            All Schedules
          </button>

          <button
            onClick={() => setActiveTab('profile')}
            aria-label="Open profile"
            aria-current={
              activeTab === 'profile' ? 'page' : undefined
            }
            className={`flex items-center gap-2 rounded-control border px-2.5 py-2 text-left text-sm font-medium transition ${
              activeTab === 'profile'
                ? 'border-accent bg-surface text-accent'
                : 'border-line-strong text-ink hover:border-accent hover:bg-surface'
            }`}
          >
            <UserCircle className="h-5 w-5 text-accent" />

            <span className="hidden max-w-32 truncate md:inline">
              {user?.user_name || 'Profile'}
            </span>
          </button>

          <button
            onClick={signOut}
            title="Sign out"
            className="flex items-center gap-1 rounded-control px-2 py-2 text-sm font-medium text-muted hover:bg-surface"
          >
            <LogOut className="h-4 w-4" />

            <span className="hidden sm:inline">Sign out</span>
          </button>
        </div>

        {/* Navigation */}
        <nav
          aria-label="Main navigation"
          className="order-last flex w-full gap-1 overflow-x-auto border-t border-line pt-2"
        >
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              aria-current={
                activeTab === item.id ? 'page' : undefined
              }
              className={`flex shrink-0 items-center gap-2 rounded-control px-3 py-2 text-sm font-medium transition sm:text-base ${
                activeTab === item.id
                  ? 'nav-active'
                  : 'text-muted hover:bg-surface'
              }`}
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </button>
          ))}

          <button
            onClick={onOpenAllSchedules}
            className="flex shrink-0 items-center gap-2 rounded-control px-3 py-2 text-sm font-medium text-muted hover:bg-surface sm:hidden"
          >
            <CalendarDays className="h-4 w-4" />
            All Schedules
          </button>
        </nav>
      </div>
    </header>
  );
}
