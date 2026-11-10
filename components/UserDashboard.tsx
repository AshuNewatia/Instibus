'use client';
import { useState } from 'react';
import { CalendarDays, Ticket } from 'lucide-react';
import PayBooking from './PayBooking';
import { useResource } from '../lib/useResource';
import type { Booking, Passenger } from '@/types/transit';

export default function UserDashboard({ user }: { user?: Passenger }) {
  const [revision, refresh] = useState(0);
  const { data, loading, error } = useResource<Booking[]>('/api/bookings', revision);
  return <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
    <p className="text-xs font-bold uppercase tracking-[0.18em] text-teal-700">Your journeys</p>
    <h1 className="mt-2 text-3xl font-black tracking-tight text-slate-900">My Bookings</h1>
    <p className="mt-2 text-sm text-slate-500">{user ? `${user.user_name} · ${user.roll_no}` : 'View and manage your reserved seats.'}</p>
    {loading && <p className="mt-8 text-sm text-slate-500">Loading tickets…</p>}
    {error && <p className="mt-8 rounded-xl bg-red-50 p-4 text-sm text-red-800" role="alert">{error}</p>}
    {data?.length === 0 && <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-10 text-center"><Ticket className="mx-auto h-8 w-8 text-teal-600" /><h2 className="mt-3 font-bold text-slate-900">No bookings yet</h2><p className="mt-1 text-sm text-slate-500">Choose a trip from the timetable to reserve your first seat.</p></div>}
    <div className="mt-7 grid gap-4 md:grid-cols-2">{data?.map(b => <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm" key={b.booking_id}>
      <div className="flex flex-wrap items-center justify-between gap-2"><span className="rounded-md border border-teal-200 bg-teal-50 px-2.5 py-1 text-xs font-bold text-teal-900">IB-{b.booking_id}</span><span className={`rounded-full px-2.5 py-1 text-xs font-bold ${b.paid != null ? 'bg-green-50 text-green-700' : 'bg-amber-50 text-amber-700'}`}>{b.paid != null ? 'Payment recorded' : 'Payment pending'}</span></div>
      <h2 className="mt-5 text-lg font-extrabold text-slate-900">{b.origin} <span className="text-teal-500">→</span> {b.destination}</h2>
      <p className="mt-2 flex items-center gap-2 text-sm text-slate-500"><CalendarDays className="h-4 w-4" />{b.day_of_week} · {b.dept_time?.slice(0, 5)}</p>
      <div className="mt-5 border-t border-slate-100 pt-4 text-sm text-slate-600">{b.paid != null ? 'Paid · ₹' + b.paid : 'Fare · ₹' + b.fare}</div>
      {b.paid == null && <PayBooking booking={b} onPaid={() => refresh(n => n + 1)} />}
    </article>)}</div>
  </section>;
}
