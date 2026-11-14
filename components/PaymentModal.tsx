'use client';
import { useState } from 'react';
import type { SubmitEvent } from 'react';
import type { BookingConfirmation, Passenger, Schedule } from '@/types/transit';

interface PaymentModalProps {
  bus: Schedule;
  user?: Passenger;
  onClose: () => void;
  onSuccess: (confirmation: BookingConfirmation) => void;
  onWaitlisted: () => void;
}

export default function PaymentModal({ bus, user, onClose, onSuccess, onWaitlisted }: PaymentModalProps) {
  const [seats, setSeats] = useState<string | number>(1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await fetch(bus.available_seats <= 0 ? '/api/waitlist' : '/api/bookings', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ schedule_id: bus.id, seat_count: Number(seats), travel_date: bus.travel_date }) });
      const data: BookingConfirmation & { error?: string } = await res.json();
      if (!res.ok) throw new Error(data.error);
      if (bus.available_seats <= 0) onWaitlisted(); else onSuccess(data);
    } catch (err) { setError(err instanceof Error ? err.message : 'Could not reserve seats.'); }
    finally { setBusy(false); }
  }
  return <div role="dialog" aria-modal="true" aria-label="Reserve seats" className="fixed inset-0 z-50 grid place-items-center bg-slate-950/50 p-4">
    <form onSubmit={submit} className="w-full max-w-md space-y-4 rounded-2xl bg-white p-6">
      <h2 className="text-2xl font-black">{bus.available_seats <= 0 ? 'Join waitlist' : 'Reserve seats'}</h2>
      <p>{bus.route_from} → {bus.route_to}<br/>{bus.travel_date} · {bus.day_of_week} · {bus.departure_time.slice(0,5)} · {bus.bus_number}</p>
      <p className="rounded-lg bg-teal-50 p-3">{user ? user.user_name + ' · ' + user.roll_no : 'Passenger unavailable'}</p>
      {bus.available_seats > 0 && <label className="block">Seats<input className="ml-3 w-16 rounded border p-1" type="number" min="1" max={Math.min(5,bus.available_seats)} required value={seats} onChange={e => setSeats(e.target.value)} /></label>}
      {bus.available_seats <= 0 && <p className="rounded-lg bg-amber-50 p-3 text-sm">One place per passenger. No payment is required now. If another bus is activated, check My Bookings to pay for your assigned seat.</p>}
      {bus.available_seats > 0 && <p>Fare for this reservation <strong>₹{(Number(bus.fare) * Number(seats)).toFixed(2)}</strong></p>}
      {error && <p role="alert">{error}</p>}
      <div className="flex gap-3"><button type="button" disabled={busy} onClick={onClose}>Close</button>
        <button disabled={busy || !user} className="rounded-lg bg-teal-400 px-4 py-2 font-bold disabled:opacity-40">{busy ? 'Reserving…' : bus.available_seats <= 0 ? 'Join waitlist' : 'Confirm reservation'}</button></div>
    </form>
  </div>;
}
