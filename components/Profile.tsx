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
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-accent">Your account</p>
        <h1 className="mt-2 font-heading text-3xl font-bold tracking-tight text-ink">My Profile</h1>
        <p className="mt-2 text-base text-muted">Your account details and quick links, all in one place.</p>
      </div>
      {loading && <div className="rounded-2xl border border-line bg-surface p-8 text-base text-muted">Loading your profile…</div>}
      {error && <div role="alert" className="rounded-2xl border border-danger bg-danger-surface p-5 text-sm text-danger">{error}</div>}
      {user && <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        <aside className="h-fit overflow-hidden rounded-2xl border border-line bg-surface">
          <div className="h-20 bg-accent-soft" />
          <div className="px-6 pb-6">
            <div className="-mt-10 flex h-20 w-20 items-center justify-center rounded-2xl border-4 border-surface bg-accent text-2xl font-bold text-on-accent">{initials}</div>
            <h2 className="mt-4 break-words font-heading text-xl font-bold text-ink">{user.user_name}</h2>
            <p className="mt-1 break-all text-base text-muted">{user.email || 'Email unavailable'}</p>
            <div className="mt-5 rounded-[14px] border border-line bg-accent-soft px-4 py-3"><p className="text-xs font-bold uppercase tracking-wider text-accent">Passenger account</p><p className="mt-1 font-mono text-sm font-bold tabular-nums text-ink">{user.roll_no || 'Roll number unavailable'}</p></div>
          </div>
        </aside>
        <div className="space-y-6">
          <div className="rounded-2xl border border-line bg-surface p-6 sm:p-7">
            <h2 className="font-heading text-lg font-bold text-ink">Account details</h2>
            <p className="mt-1 text-base text-muted">Information associated with your institute account.</p>
            <dl className="mt-6 grid gap-4 sm:grid-cols-2">{details.map(({ label, value, icon: Icon }) => <div key={label} className="flex gap-3 rounded-[14px] border border-line bg-background p-4"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px] bg-accent-soft text-accent"><Icon className="h-5 w-5" /></span><div className="min-w-0"><dt className="text-sm font-semibold text-muted">{label}</dt><dd className="mt-1 break-words text-base font-bold text-ink">{value || 'Not available'}</dd></div></div>)}</dl>
          </div>
          <div className="rounded-2xl border border-line bg-surface p-6 sm:p-7">
            <h2 className="font-heading text-lg font-bold text-ink">Quick access</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">{([{ label: 'My bookings', description: 'View your reservations', icon: Ticket, tab: 'dashboard' }, { label: 'Trip requests', description: 'View or submit a request', icon: Route, tab: 'requests' }] as const).map(({ label, description, icon: Icon, tab }) => <button key={tab} onClick={() => onNavigate(tab)} className="flex min-h-14 items-center gap-3 rounded-[14px] border border-line p-4 text-left transition hover:border-accent hover:bg-accent-soft"><Icon className="h-5 w-5 shrink-0 text-accent" /><span className="flex-1"><span className="block text-base font-bold text-ink">{label}</span><span className="mt-1 block text-sm text-muted">{description}</span></span><ArrowRight className="h-4 w-4 text-muted" /></button>)}</div>
          </div>
        </div>
      </div>}
    </section>
  );
}
