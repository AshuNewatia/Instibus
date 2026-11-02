'use client';
import { useRouter } from 'next/navigation';
import { Bus, CalendarDays, Database, LogOut, Route, Ticket, UserCircle } from 'lucide-react';

export default function Header({ activeTab, setActiveTab, user, onOpenAllSchedules }) {
  const router = useRouter();
  const signOut = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.replace('/login');
    router.refresh();
  };

  const navItems = [
    { id: 'book', label: 'Book Trip', icon: Route },
    { id: 'dashboard', label: 'My Bookings', icon: Ticket },
    { id: 'data', label: 'Project Data', icon: Database },
    { id: 'requests', label: 'Trip Requests', icon: Bus },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-yellow-100 bg-white/90 backdrop-blur">
      <div className="mx-auto flex min-h-16 max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2">
        <div className="flex items-center gap-2.5">
          <div className="rounded-xl bg-yellow-400 p-2 text-slate-950 shadow-sm">
            <Bus className="h-5 w-5" />
          </div>
          <span className="text-xl font-black tracking-tight text-slate-950">
            InstiBus <span className="text-yellow-600">Transit</span>
          </span>
        </div>

        <nav className="order-last flex w-full gap-1 overflow-x-auto rounded-xl border border-yellow-100 bg-yellow-50 p-1 lg:order-none lg:w-auto">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition ${
                activeTab === item.id
                  ? 'bg-yellow-400 text-slate-950 shadow-sm'
                  : 'text-slate-600 hover:bg-white hover:text-slate-950'
              }`}
            >
              <item.icon className="h-4 w-4" />
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          <button
            onClick={onOpenAllSchedules}
            className="hidden items-center gap-1.5 rounded-lg px-2 py-2 text-sm font-semibold text-slate-600 transition hover:bg-yellow-50 hover:text-yellow-700 sm:flex"
          >
            <CalendarDays className="h-4 w-4" />
            <span>Weekly Schedule</span>
          </button>
          <div className="flex items-center gap-1.5 rounded-lg border border-yellow-100 bg-yellow-50 px-3 py-1.5 text-sm font-bold text-slate-700">
            <UserCircle className="h-4 w-4 text-yellow-600" />
            <span>{user?.user_name || 'Passenger'}</span>
          </div>
          <button
            onClick={signOut}
            title="Sign out"
            className="flex items-center gap-1.5 rounded-lg px-2 py-2 text-sm font-semibold text-slate-600 transition hover:bg-yellow-50 hover:text-yellow-700"
          >
            <LogOut className="h-4 w-4" />
            <span className="hidden sm:inline">Sign out</span>
          </button>
        </div>
      </div>
    </header>
  );
}
