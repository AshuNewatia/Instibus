'use client';
import { useState } from 'react';
import PayBooking from './PayBooking';
import { useResource } from '../lib/useResource';

export default function UserDashboard({ user }) {
  const [revision, refresh] = useState(0);
  const { data, loading, error } = useResource('/api/bookings', revision);
  return <section className="mx-auto max-w-4xl p-6 md:py-10">
    <h1 className="text-3xl font-black">My bookings</h1>
    {user && <p className="mt-1 text-slate-600">{user.user_name} · {user.roll_no}</p>}
    {loading && <p className="mt-5">Loading tickets…</p>}
    {error && <p className="mt-5" role="alert">{error}</p>}
    {data?.length === 0 && <p className="mt-5">You have no tickets yet. Choose a trip from the timetable.</p>}
    <div className="mt-5 grid gap-3">{data?.map(b => <article className="rounded-2xl border border-yellow-200 bg-white p-5" key={b.booking_id}>
      <span className="rounded bg-yellow-100 px-2 py-1 text-xs font-bold">IB-{b.booking_id}</span>
      <h2 className="mt-3 text-lg font-bold">{b.origin} → {b.destination}</h2>
      <p>{b.day_of_week} · {b.dept_time.slice(0, 5)}</p>
      <p className="mt-2 text-sm text-slate-600">{b.paid != null ? 'Payment recorded · ₹' + b.paid : 'No payment recorded · Fare ₹' + b.fare}</p>
      {b.paid == null && <PayBooking booking={b} onPaid={() => refresh(n => n + 1)} />}
    </article>)}</div>
  </section>;
}
