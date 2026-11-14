'use client';

import { ArrowRight, CalendarDays, GraduationCap, Mail, Route, Ticket, UserRound } from 'lucide-react';
import type { Passenger, PassengerTab } from '@/types/transit';

interface ProfileProps {
  user?: Passenger;
  loading?: boolean;
  error?: string;
  onNavigate: (tab: PassengerTab) => void;
}

export default function Profile({ user, loading, error, onNavigate }: ProfileProps) {
  const initials = (user?.user_name || 'Passenger').trim().split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase();
  const details = [
    { label: 'Full name', value: user?.user_name, icon: UserRound },
    { label: 'Institute email', value: user?.email, icon: Mail },
    { label: 'Roll number', value: user?.roll_no, icon: GraduationCap },
    { label: 'Year', value: user?.year ? `Year ${user.year}` : null, icon: CalendarDays },
  ];

  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
      <div className="mb-7">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-teal-700">Your account</p>
        <h1 className="mt-2 text-3xl font-black tracking-tight text-slate-900">My Profile</h1>
        <p className="mt-2 text-sm text-slate-500">Your account details and quick links, all in one place.</p>
      </div>
      {loading && <div className="rounded-2xl border border-slate-200 bg-white p-8 text-sm text-slate-500">Loading your profile…</div>}
      {error && <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-800">{error}</div>}
      {user && <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        <aside className="h-fit overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="h-20 bg-[#99f6e4]" />
          <div className="px-6 pb-6">
            <div className="-mt-10 flex h-20 w-20 items-center justify-center rounded-2xl border-4 border-white bg-slate-900 text-2xl font-black text-teal-300">{initials}</div>
            <h2 className="mt-4 break-words text-xl font-extrabold text-slate-900">{user.user_name}</h2>
            <p className="mt-1 break-all text-sm text-slate-500">{user.email || 'Email unavailable'}</p>
            <div className="mt-5 rounded-xl bg-teal-50 px-4 py-3"><p className="text-[10px] font-bold uppercase tracking-wider text-teal-800">Passenger account</p><p className="mt-1 text-sm font-bold text-slate-800">{user.roll_no || 'Roll number unavailable'}</p></div>
          </div>
        </aside>
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-7">
            <h2 className="text-lg font-extrabold text-slate-900">Account details</h2>
            <p className="mt-1 text-sm text-slate-500">Information associated with your institute account.</p>
            <dl className="mt-6 grid gap-4 sm:grid-cols-2">{details.map(({ label, value, icon: Icon }) => <div key={label} className="flex gap-3 rounded-xl border border-slate-100 bg-slate-50 p-4"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-teal-100 text-teal-800"><Icon className="h-5 w-5" /></span><div className="min-w-0"><dt className="text-xs font-semibold text-slate-500">{label}</dt><dd className="mt-1 break-words text-sm font-bold text-slate-900">{value || 'Not available'}</dd></div></div>)}</dl>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-7">
            <h2 className="text-lg font-extrabold text-slate-900">Quick access</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">{([{ label: 'My bookings', description: 'View your reservations', icon: Ticket, tab: 'dashboard' }, { label: 'Trip requests', description: 'View or submit a request', icon: Route, tab: 'requests' }] as const).map(({ label, description, icon: Icon, tab }) => <button key={tab} onClick={() => onNavigate(tab)} className="flex items-center gap-3 rounded-xl border border-slate-200 p-4 text-left transition hover:border-teal-400 hover:bg-teal-50"><Icon className="h-5 w-5 shrink-0 text-teal-700" /><span className="flex-1"><span className="block text-sm font-bold text-slate-900">{label}</span><span className="mt-1 block text-xs text-slate-500">{description}</span></span><ArrowRight className="h-4 w-4 text-slate-400" /></button>)}</div>
          </div>
        </div>
      </div>}
    </section>
  );
}
