'use client';

import { useState } from 'react';

import type { Booking } from '@/types/transit';
import type {
  PaymentRequest,
  PaymentResult,
} from '@/types/razorpay';

let loadingScript: Promise<void> | undefined;

function loadCheckout(): Promise<void> {
  if (window.Razorpay) {
    return Promise.resolve();
  }

  if (!loadingScript) {
    loadingScript = new Promise<void>((resolve, reject) => {
      const script = document.createElement('script');

      script.src = 'https://checkout.razorpay.com/v1/checkout.js';

      script.onload = () => resolve();

      script.onerror = () => {
        loadingScript = undefined;
        script.remove();

        reject(
          new Error(
            'Could not load Razorpay. Check your connection and try again.'
          )
        );
      };

      document.head.appendChild(script);
    });
  }

  return loadingScript;
}

async function submit(
  payload: PaymentRequest
): Promise<PaymentResult> {
  const response = await fetch('/api/payments', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  const data: PaymentResult & { error?: string } =
    await response.json();

  if (!response.ok) {
    throw new Error(data.error || 'Payment request failed.');
  }

  return data;
}

interface PayBookingProps {
  booking: Booking;
  onPaid: () => void;
}

export default function PayBooking({
  booking,
  onPaid,
}: PayBookingProps) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  function finish(result: PaymentResult) {
    if (result.state === 'paid') {
      const link = document.createElement('a');

      link.href = '/api/boarding-pass/' + booking.booking_id;
      link.download = `InstiBus-IB-${booking.booking_id}.pdf`;

      document.body.appendChild(link);
      link.click();
      link.remove();

      onPaid();
    }

    if (result.state === 'pending') {
      setMessage(
        'Payment authorised. Click again to check capture status.'
      );
    }

    setBusy(false);
  }

  async function pay() {
    setBusy(true);
    setMessage('');

    try {
      const order = await submit({
        action: 'checkout',
        booking_id: booking.booking_id,
      });

      if (order.state !== 'checkout') {
        return finish(order);
      }

      await loadCheckout();

      const Razorpay = window.Razorpay;

      if (!Razorpay) {
        throw new Error(
          'Razorpay checkout is unavailable. Please try again.'
        );
      }

      const widget = new Razorpay({
        key: order.key,
        amount: order.amount,
        currency: order.currency,
        order_id: order.order_id,

        name: 'InstiBus Transit',

        description: 'Test fare for IB-' + booking.booking_id,

        theme: {
          color: '#1E6B4F',
        },

        modal: {
          ondismiss: () => {
            setBusy(false);

            setMessage(
              'Checkout closed. You can resume this booking.'
            );
          },
        },

        handler: async (response) => {
          try {
            const result = await submit({
              ...response,
              action: 'verify',
              booking_id: booking.booking_id,
            });

            finish(result);
          } catch (error) {
            setMessage(
              error instanceof Error
                ? error.message
                : 'Could not verify the payment.'
            );

            setBusy(false);
          }
        },
      });

      widget.open();
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : 'Payment request failed.'
      );

      setBusy(false);
    }
  }

  return (
    <div className="mt-3">
      <button
        type="button"
        disabled={busy}
        onClick={pay}
        className="min-h-12 rounded-[14px] bg-accent px-5 text-sm font-bold text-on-accent disabled:opacity-50"
      >
        {busy ? 'Processing…' : 'Pay fare · Test mode'}
      </button>

      {message && (
        <p role="status" className="mt-2 rounded-[14px] bg-accent-soft p-3 text-sm text-ink">
          {message}
        </p>
      )}
    </div>
  );
}
