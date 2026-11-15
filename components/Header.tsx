'use client';

import { useRouter } from 'next/navigation';
import Link from 'next/link';
import type { Passenger, PassengerTab } from '@/types/transit';
import ThemeToggle from '@/components/ThemeToggle';
import {
  Bus,
  Megaphone,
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
    { id: 'announcements', label: 'Announcements', icon: Megaphone },
  ] as const;

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-surface">
      {/* Top strip */}
      <div className="flex justify-between bg-accent-soft px-4 py-1 text-[10px] font-bold tracking-wider text-accent sm:px-6 sm:text-xs">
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
          <span className="rounded-[14px] bg-accent p-2.5 text-on-accent">
            <Bus className="h-6 w-6" />
          </span>

          <span>
            <span className="block font-heading text-lg font-bold leading-tight tracking-tight text-ink">
              INSTIBUS TRANSIT
            </span>

            <span className="block text-[10px] font-medium uppercase tracking-wide text-muted">
              IIT Indore campus transport
            </span>
          </span>
        </button>

        {/* Header actions */}
        <div className="flex items-center gap-2 sm:gap-3">
          {user?.is_admin && <Link href="/admin" className="rounded-[14px] border border-line px-3 py-2 text-xs font-bold text-accent hover:bg-accent-soft">Admin portal</Link>}
          <button
            onClick={onOpenAllSchedules}
            className="hidden min-h-11 items-center gap-1.5 rounded-[14px] border border-line bg-surface px-4 text-xs font-bold text-ink hover:bg-accent-soft sm:flex"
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
            className={`flex items-center gap-2 rounded-xl border px-2.5 py-2 text-left text-xs font-semibold transition ${
              activeTab === 'profile'
              ? 'border-accent bg-accent-soft text-accent'
                : 'border-line text-ink hover:border-accent hover:bg-accent-soft'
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
            className="flex min-h-11 items-center gap-1 rounded-[14px] px-3 text-xs font-bold text-muted hover:bg-accent-soft hover:text-ink"
          >
            <LogOut className="h-4 w-4" />

            <span className="hidden sm:inline">Sign out</span>
          </button>
          <ThemeToggle />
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
              className={`flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-xs font-bold transition sm:text-sm ${
                activeTab === item.id
                  ? 'bg-accent text-on-accent'
                  : 'text-muted hover:bg-accent-soft hover:text-ink'
              }`}
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </button>
          ))}

          <button
            onClick={onOpenAllSchedules}
            className="flex min-h-11 shrink-0 items-center gap-2 rounded-[14px] px-3 py-2 text-xs font-bold text-muted hover:bg-accent-soft hover:text-ink sm:hidden"
          >
            <CalendarDays className="h-4 w-4" />
            All Schedules
          </button>
        </nav>
      </div>
    </header>
  );
}
