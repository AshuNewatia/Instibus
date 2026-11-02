'use client';
import { useState } from 'react';

export default function PaymentModal({ bus, user, onClose, onSuccess }) {
  const [seats, setSeats] = useState(1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/bookings', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ schedule_id: bus.id, seat_count: Number(seats) }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      onSuccess(data);
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }
  return <div role="dialog" aria-modal="true" aria-label="Reserve seats" className="fixed inset-0 z-50 grid place-items-center bg-slate-950/50 p-4">
    <form onSubmit={submit} className="w-full max-w-md space-y-4 rounded-2xl bg-white p-6">
      <h2 className="text-2xl font-black">Reserve seats</h2>
      <p>{bus.route_from} → {bus.route_to}<br/>{bus.day_of_week} · {bus.departure_time.slice(0,5)} · {bus.bus_number}</p>
      <p className="rounded-lg bg-yellow-50 p-3">{user ? user.user_name + ' · ' + user.roll_no : 'Demo passenger unavailable'}</p>
      <label className="block">Seats<input className="ml-3 w-16 rounded border p-1" type="number" min="1" max={Math.min(5,bus.available_seats)} required value={seats} onChange={e => setSeats(e.target.value)} /></label>
      <p>Fare for this reservation <strong>₹{(Number(bus.fare) * Number(seats)).toFixed(2)}</strong></p>
      {error && <p role="alert">{error}</p>}
      <div className="flex gap-3"><button type="button" disabled={busy} onClick={onClose}>Close</button>
        <button disabled={busy || !user} className="rounded-lg bg-yellow-400 px-4 py-2 font-bold disabled:opacity-40">{busy ? 'Reserving…' : 'Confirm reservation'}</button></div>
    </form>
  </div>;
}
