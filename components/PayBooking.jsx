'use client';
import { useState } from 'react';

let loadingScript;
function loadCheckout() {
  if (window.Razorpay) return Promise.resolve();
  if (!loadingScript) {
    loadingScript = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.onload = resolve;
      script.onerror = () => {
        loadingScript = undefined;
        script.remove();
        reject(new Error('Could not load Razorpay. Check your connection and try again.'));
      };
      document.head.appendChild(script);
    });
  }
  return loadingScript;
}

async function submit(payload) {
  const response = await fetch('/api/payments', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Payment request failed.');
  return data;
}

export default function PayBooking({ booking, onPaid }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  function finish(result) {
    if (result.state === 'paid') onPaid();
    if (result.state === 'pending') setMessage('Payment authorised. Click again to check capture status.');
    setBusy(false);
  }
  async function pay() {
    setBusy(true);
    setMessage('');
    try {
      const order = await submit({ action: 'checkout', booking_id: booking.booking_id });
      if (order.state !== 'checkout') return finish(order);
      await loadCheckout();
      const widget = new window.Razorpay({
        key: order.key, amount: order.amount, currency: order.currency, order_id: order.order_id,
        name: 'InstiBus Transit', description: 'Test fare for IB-' + booking.booking_id,
        theme: { color: '#eab308' },
        modal: { ondismiss: () => { setBusy(false); setMessage('Checkout closed. You can resume this booking.'); } },
        handler: async response => {
          try { finish(await submit({ ...response, action: 'verify', booking_id: booking.booking_id })); }
          catch (error) { setMessage(error.message); setBusy(false); }
        },
      });
      widget.open();
    } catch (error) { setMessage(error.message); setBusy(false); }
  }
  return <div className="mt-3">
    <button type="button" disabled={busy} onClick={pay} className="rounded-lg bg-yellow-400 px-4 py-2 text-sm font-bold disabled:opacity-50">
      {busy ? 'Processing…' : 'Pay fare · Test mode'}
    </button>
    {message && <p role="status" className="mt-2 text-sm">{message}</p>}
  </div>;
}
