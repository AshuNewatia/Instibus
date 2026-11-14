'use client';
import { useId, useState } from 'react';
import { AlertCircle, ArrowRight, Clock3, Minus, Plus, Ticket } from 'lucide-react';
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
  const seatInputId = useId();
  const [seats, setSeats] = useState<string | number>(1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await fetch(bus.available_seats <= 0 ? '/api/waitlist' : '/api/bookings', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ schedule_id: bus.id, seat_count: Number(seats) }) });
      const data: BookingConfirmation & { error?: string } = await res.json();
      if (!res.ok) throw new Error(data.error);
      if (bus.available_seats <= 0) onWaitlisted(); else onSuccess(data);
    } catch (err) { setError(err instanceof Error ? err.message : 'Could not reserve seats.'); }
    finally { setBusy(false); }
  }
  return <div role="dialog" aria-modal="true" aria-label="Reserve seats" className="reservation-overlay fixed inset-0 z-50">
    <form onSubmit={submit} className="reservation-panel">
      <p className="reservation-eyebrow"><Ticket size={18} aria-hidden="true" />InstiBus / Reservation</p>
      <div className="reservation-heading"><h2>{bus.available_seats <= 0 ? 'Join waitlist' : 'Reserve seats'}</h2></div>
      <div className="reservation-route">
        <strong>{bus.route_from} <span aria-hidden="true">→</span> {bus.route_to}</strong>
        <p className="reservation-time"><Clock3 size={16} aria-hidden="true" />{bus.day_of_week} · {bus.departure_time.slice(0,5)} · {bus.bus_number}</p>
      </div>
      <p className="reservation-passenger">{user ? user.user_name + ' · ' + user.roll_no : 'Passenger unavailable'}</p>
      {bus.available_seats > 0 && <div className="seat-count">
        <label htmlFor={seatInputId}>Number of seats</label>
        <div className="seat-stepper">
          <button type="button" className="button-secondary" aria-label="Remove one seat" disabled={busy || Number(seats) <= 1} onClick={() => setSeats(Math.max(1, Number(seats) - 1))}><Minus size={18} aria-hidden="true" /></button>
          <input id={seatInputId} aria-describedby={`${seatInputId}-hint`} className="seat-count-input" type="number" min="1" max={Math.min(5,bus.available_seats)} required value={seats} onChange={e => setSeats(e.target.value)} />
          <button type="button" className="button-primary" aria-label="Add one seat" disabled={busy || Number(seats) >= Math.min(5,bus.available_seats)} onClick={() => setSeats(Math.min(Math.min(5,bus.available_seats), Math.max(1, Number(seats) + 1)))}><Plus size={18} aria-hidden="true" /></button>
        </div>
        <p id={`${seatInputId}-hint`} className="seat-count-hint">{bus.available_seats} available · Up to {Math.min(5,bus.available_seats)} per booking</p>
      </div>}
      {bus.available_seats <= 0 && <p className="reservation-notice"><Clock3 size={20} className="shrink-0" aria-hidden="true" /><span>One place per passenger. No payment is required now. If another bus is activated, check My Bookings to pay for your assigned seat.</span></p>}
      {bus.available_seats > 0 && <p className="reservation-fare">Fare for this reservation <strong aria-live="polite">₹{(Number(bus.fare) * Number(seats)).toFixed(2)}</strong></p>}
      {error && <p role="alert" className="reservation-error"><AlertCircle size={18} className="shrink-0" aria-hidden="true" />{error}</p>}
      <div className="reservation-actions"><button type="button" disabled={busy} onClick={onClose} className="button-secondary">Close</button>
        <button disabled={busy || !user} className="button-primary ticket-button">{busy ? 'Reserving…' : bus.available_seats <= 0 ? 'Join waitlist' : 'Confirm reservation'}<ArrowRight size={18} aria-hidden="true" /></button></div>
    </form>
  </div>;
}
