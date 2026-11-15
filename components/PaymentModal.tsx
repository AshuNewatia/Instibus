'use client';
import { useEffect, useRef, useState } from 'react';
import type { SubmitEvent } from 'react';
import type { BookingConfirmation, Passenger, Schedule } from '@/types/transit';
import '@/types/razorpay'; // declares window.Razorpay

interface PaymentModalProps {
  bus: Schedule;
  user?: Passenger;
  onClose: () => void;
  onSuccess: (confirmation: BookingConfirmation) => void;
  onWaitlisted: () => void;
}

function loadCheckout(): Promise<void> {
  if (window.Razorpay) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Could not load the payment window. Check your connection.'));
    document.body.appendChild(script);
  });
}

export default function PaymentModal({ bus, user, onClose, onSuccess, onWaitlisted }: PaymentModalProps) {
  const full = bus.available_seats <= 0;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [charged, setCharged] = useState(false); // payment was taken; never offer a second payment
  const started = useRef(false);
  const finished = useRef(false); // true once payment succeeded, so dismiss never shows an error

  // Waitlist: no payment, just join.
  async function joinWaitlist(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true); setError('');
    try {
      const res = await fetch('/api/waitlist', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ schedule_id: bus.id, seat_count: 1, travel_date: bus.travel_date }) });
      const data: { error?: string } = await res.json();
      if (!res.ok) throw new Error(data.error);
      onWaitlisted();
    } catch (err) { setError(err instanceof Error ? err.message : 'Could not join the waitlist.'); }
    finally { setBusy(false); }
  }

  // Seat available: create an order (no booking yet), open Razorpay, confirm only after payment.
  async function startPayment() {
    setBusy(true); setError(''); finished.current = false;
    try {
      await loadCheckout();
      const res = await fetch('/api/payments/create-order', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ schedule_id: bus.id, travel_date: bus.travel_date }) });
      const order = await res.json();
      if (!res.ok) throw new Error(order.error ?? 'Could not start payment.');

      const checkout = new window.Razorpay!({
        key: order.key_id, amount: order.amount, currency: order.currency, order_id: order.order_id,
        name: 'Instibus', description: `${bus.route_from} → ${bus.route_to}, ${bus.travel_date}`,
        prefill: { name: user?.user_name }, theme: { color: '#1E6B4F' },
        handler: async (response) => {
          finished.current = true; setCharged(true);
          try {
            const vr = await fetch('/api/payments/verify', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(response) });
            const data: BookingConfirmation & { error?: string } = await vr.json();
            if (!vr.ok) throw new Error(data.error);
            onSuccess(data);
          } catch (err) {
            setError(err instanceof Error && err.message ? err.message
              : 'Payment went through but we could not confirm it. Do not pay again; check My Bookings or contact support.');
            setCharged(true);
            setBusy(false);
          }
        },
        modal: { ondismiss: () => { if (finished.current) return; setBusy(false); setError('Payment was not completed. No booking was made.'); } },
      });
      checkout.on('payment.failed', (r) => { setBusy(false); setError((r.error?.description ?? 'Payment failed') + '. No booking was made.'); });
      checkout.open();
    } catch (err) { setError(err instanceof Error ? err.message : 'Could not start payment.'); setBusy(false); }
  }

  // "Book ticket" -> Razorpay opens immediately.
  useEffect(() => {
    if (!full && user && !started.current) { started.current = true; void startPayment(); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const summary = <>
    <p className="border-b border-dashed border-line pb-4 text-lg font-semibold">{bus.route_from} → {bus.route_to}<br /><span className="font-mono text-sm tabular-nums text-muted">{bus.travel_date} · {bus.day_of_week} · {bus.departure_time.slice(0, 5)} · {bus.bus_number}</span></p>
    <p className="rounded-[14px] border border-line bg-accent-soft p-4 text-ink">{user ? user.user_name + ' · ' + user.roll_no : 'Passenger unavailable'}</p>
  </>;

  if (full) return <div role="dialog" aria-modal="true" aria-label="Join waitlist" className="fixed inset-0 z-50 flex items-end justify-center bg-ink/50 p-0 sm:items-center sm:p-4">
    <form onSubmit={joinWaitlist} className="w-full max-w-md space-y-4 rounded-t-2xl border border-line bg-surface p-6 text-ink sm:rounded-2xl">
      <h2 className="font-heading text-2xl font-bold">Join waitlist</h2>
      {summary}
      <p className="rounded-[14px] border border-warn bg-warn-surface p-4 text-sm text-warn">This bus is full. One place per passenger. No payment is required now; if a seat or another bus becomes available you can pay for it from My Bookings.</p>
      {error && <p role="alert" className="rounded-[14px] bg-danger-surface p-3 text-danger">{error}</p>}
      <div className="flex gap-3"><button type="button" disabled={busy} onClick={onClose}>Close</button>
        <button disabled={busy || !user} className="ticket-button min-h-12 px-5 font-bold disabled:opacity-40">{busy ? 'Joining…' : 'Join waitlist'}</button></div>
    </form>
  </div>;

  return <div role="dialog" aria-modal="true" aria-label="Book ticket" className="fixed inset-0 z-50 flex items-end justify-center bg-ink/50 p-0 sm:items-center sm:p-4">
    <div className="w-full max-w-md space-y-4 rounded-t-2xl border border-line bg-surface p-6 text-ink sm:rounded-2xl">
      <h2 className="font-heading text-2xl font-bold">Book ticket</h2>
      {summary}
      <p className="text-base">One seat per passenger. Fare <strong className="font-mono tabular-nums">₹{Number(bus.fare).toFixed(2)}</strong></p>
      {busy && !error && <p aria-live="polite" className="text-muted">Opening payment…</p>}
      {error && <p role="alert" className="rounded-[14px] bg-danger-surface p-3 text-danger">{error}</p>}
      <div className="flex gap-3"><button type="button" onClick={onClose}>Close</button>
        {!busy && !charged && <button type="button" disabled={!user} onClick={startPayment} className="ticket-button min-h-12 px-5 font-bold disabled:opacity-40">{error ? 'Try payment again' : 'Pay now'}</button>}</div>
    </div>
  </div>;
}
