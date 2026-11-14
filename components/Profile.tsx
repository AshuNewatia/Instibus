'use client';
import ErrorNotice from '@/components/ErrorNotice';

import LoadingState from './LoadingState';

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
        <p className="text-sm font-medium uppercase tracking-sign text-accent">Your account</p>
        <h1 className="mt-2 text-3xl  tracking-tight text-ink">My Profile</h1>
        <p className="mt-2 text-base text-muted">Your account details and quick links, all in one place.</p>
      </div>
      {loading && <LoadingState label="Loading your profile…" />}
      {error && <ErrorNotice className="rounded-panel border p-5 text-base">{error}</ErrorNotice>}
      {user && <div className="profile-grid grid gap-6">
        <aside className="h-fit overflow-hidden rounded-panel border border-line bg-surface">
          <div className="h-20 bg-signal-soft" />
          <div className="px-6 pb-6">
            <div className="-mt-10 flex h-20 w-20 items-center justify-center rounded-panel border-4 border-surface bg-surface text-2xl font-medium text-ink">{initials}</div>
            <h2 className="mt-4 break-words text-xl  text-ink">{user.user_name}</h2>
            <p className="mt-1 break-all text-base text-muted">{user.email || 'Email unavailable'}</p>
            <div className="mt-5 rounded-control bg-signal-soft px-4 py-3"><p className="text-label font-medium uppercase tracking-wider text-accent">Passenger account</p><p className="mt-1 text-base font-medium text-ink">{user.roll_no || 'Roll number unavailable'}</p></div>
          </div>
        </aside>
        <div className="space-y-6">
          <div className="rounded-panel border border-line bg-surface p-6 sm:p-7">
            <h2 className="text-lg  text-ink">Account details</h2>
            <p className="mt-1 text-base text-muted">Information associated with your institute account.</p>
            <dl className="mt-6 grid gap-4 sm:grid-cols-2">{details.map(({ label, value, icon: Icon }) => <div key={label} className="flex gap-3 rounded-control border border-line bg-canvas p-4"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-control bg-signal-soft text-accent"><Icon className="h-5 w-5" /></span><div className="min-w-0"><dt className="text-sm font-medium text-muted">{label}</dt><dd className="mt-1 break-words text-base font-medium text-ink">{value || 'Not available'}</dd></div></div>)}</dl>
          </div>
          <div className="rounded-panel border border-line bg-surface p-6 sm:p-7">
            <h2 className="text-lg  text-ink">Quick access</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">{([{ label: 'My bookings', description: 'View your reservations', icon: Ticket, tab: 'dashboard' }, { label: 'Trip requests', description: 'View or submit a request', icon: Route, tab: 'requests' }] as const).map(({ label, description, icon: Icon, tab }) => <button key={tab} onClick={() => onNavigate(tab)} className="flex items-center gap-3 rounded-control border border-line p-4 text-left transition hover:border-accent hover:bg-signal-soft"><Icon className="h-5 w-5 shrink-0 text-accent" /><span className="flex-1"><span className="block text-base font-medium text-ink">{label}</span><span className="mt-1 block text-sm text-muted">{description}</span></span><ArrowRight className="h-4 w-4 text-muted" /></button>)}</div>
          </div>
        </div>
      </div>}
    </section>
  );
}
