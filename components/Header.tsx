'use client';

import { useRouter } from 'next/navigation';
import Link from 'next/link';
import type { Passenger, PassengerTab } from '@/types/transit';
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
    <header className="sticky top-0 z-40 border-b border-slate-700 bg-slate-900 shadow-sm">
      {/* Top strip */}
      <div className="flex justify-between bg-slate-950 px-4 py-1 text-[10px] font-bold tracking-wider text-teal-300 sm:px-6 sm:text-xs">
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
          <span className="rounded bg-[#99f6e4] p-2.5 text-slate-950">
            <Bus className="h-6 w-6" />
          </span>

          <span>
            <span className="block text-lg font-extrabold leading-tight tracking-tight text-white">
              INSTIBUS TRANSIT
            </span>

            <span className="block text-[10px] font-medium uppercase tracking-wide text-slate-400">
              IIT Indore campus transport
            </span>
          </span>
        </button>

        {/* Header actions */}
        <div className="flex items-center gap-2 sm:gap-3">
          {user?.is_admin && <Link href="/admin" className="rounded-lg border border-teal-500 px-3 py-2 text-xs font-bold text-teal-200 hover:bg-slate-800">Admin portal</Link>}
          <button
            onClick={onOpenAllSchedules}
            className="hidden items-center gap-1.5 rounded-lg border border-slate-600 bg-slate-800 px-3 py-2 text-xs font-bold text-teal-200 transition hover:bg-slate-700 sm:flex"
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
                ? 'border-teal-400 bg-slate-800 text-teal-200'
                : 'border-slate-600 text-slate-100 hover:border-teal-300 hover:bg-slate-800'
            }`}
          >
            <UserCircle className="h-5 w-5 text-teal-300" />

            <span className="hidden max-w-32 truncate md:inline">
              {user?.user_name || 'Profile'}
            </span>
          </button>

          <button
            onClick={signOut}
            title="Sign out"
            className="flex items-center gap-1 rounded-lg px-2 py-2 text-xs font-bold text-slate-300 hover:bg-slate-800"
          >
            <LogOut className="h-4 w-4" />

            <span className="hidden sm:inline">Sign out</span>
          </button>
        </div>

        {/* Navigation */}
        <nav
          aria-label="Main navigation"
          className="order-last flex w-full gap-1 overflow-x-auto border-t border-slate-700 pt-2"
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
                  ? 'bg-[#99f6e4] text-slate-950'
                  : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </button>
          ))}

          <button
            onClick={onOpenAllSchedules}
            className="flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-xs font-bold text-slate-300 hover:bg-slate-800 sm:hidden"
          >
            <CalendarDays className="h-4 w-4" />
            All Schedules
          </button>
        </nav>
      </div>
    </header>
  );
}
