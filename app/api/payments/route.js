import { createHmac, timingSafeEqual } from 'node:crypto';
import pool from '../../../lib/db';
import { getUserId, unauthorized } from '../../../lib/session';

class PaymentError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

async function razorpay(path, credentials, payload) {
  const response = await fetch('https://api.razorpay.com/v1/' + path, {
    method: payload ? 'POST' : 'GET',
    headers: { Authorization: 'Basic ' + credentials, 'Content-Type': 'application/json' },
    body: payload ? JSON.stringify(payload) : undefined,
    signal: AbortSignal.timeout(10000),
    cache: 'no-store',
  });
  if (!response.ok) throw new PaymentError('Razorpay could not complete the request. Check your test keys and try again.', 502);
  return response.json();
}

async function recordCapture(client, booking, payment) {
  if (!/^pay_[a-zA-Z0-9]+$/.test(payment.id) ||
      payment.order_id !== booking.razorpay_order_id || payment.amount !== booking.checkout_amount_paise ||
      payment.currency !== 'INR' || payment.status !== 'captured' || payment.amount_refunded > 0)
    throw new PaymentError('The captured payment does not match this booking.', 409);

  // The project assigns integer payment IDs explicitly, including its seeded rows.
  await client.query('LOCK TABLE transit.payments IN SHARE ROW EXCLUSIVE MODE');
  await client.query(
    `INSERT INTO transit.payments (payment_id, booking_id, amount, razorpay_payment_id)
     SELECT COALESCE(MAX(payment_id), 0) + 1, $1, $2::numeric / 100, $3 FROM transit.payments`,
    [booking.booking_id, booking.checkout_amount_paise, payment.id]
  );
  return { state: 'paid' };
}

function verifySignature(booking, body, secret) {
  if (!booking.razorpay_order_id || body.razorpay_order_id !== booking.razorpay_order_id ||
      !/^pay_[a-zA-Z0-9]+$/.test(body.razorpay_payment_id) || !/^[a-fA-F0-9]{64}$/.test(body.razorpay_signature))
    throw new PaymentError('Invalid checkout details.', 400);
  const digest = createHmac('sha256', secret).update(booking.razorpay_order_id + '|' + body.razorpay_payment_id).digest();
  if (!timingSafeEqual(digest, Buffer.from(body.razorpay_signature, 'hex')))
    throw new PaymentError('Payment signature verification failed.', 400);
}

async function checkout(client, booking, credentials, keyId) {
  if (!booking.razorpay_order_id) {
    const amount = booking.fare_paise;
    if (amount < 100) throw new PaymentError('Gateway checkout requires a fare of at least ₹1.', 400);
    const order = await razorpay('orders', credentials, {
      amount, currency: 'INR', notes: { instibus_booking_id: String(booking.booking_id) }
    });
    if (!/^order_[a-zA-Z0-9]+$/.test(order.id) || order.amount !== amount || order.currency !== 'INR')
      throw new PaymentError('Razorpay returned an unexpected order.', 502);
    await client.query('UPDATE transit.bookings SET razorpay_order_id = $1, checkout_amount_paise = $2 WHERE booking_id = $3',
      [order.id, amount, booking.booking_id]);
    return { state: 'checkout', key: keyId, order_id: order.id, amount, currency: 'INR' };
  }

  // Recover a captured payment even when the browser closed before verification.
  const history = await razorpay('orders/' + booking.razorpay_order_id + '/payments', credentials);
  const captured = history.items.find(payment => payment.status === 'captured');
  if (captured) return recordCapture(client, booking, captured);
  if (history.items.some(payment => payment.status === 'refunded'))
    throw new PaymentError('This payment was refunded. Review it in the test dashboard.', 409);
  if (history.items.some(payment => payment.status === 'authorized')) return { state: 'pending' };
  return { state: 'checkout', key: keyId, order_id: booking.razorpay_order_id, amount: booking.checkout_amount_paise, currency: 'INR' };
}

export async function POST(request) {
  const userId = await getUserId();
  if (!userId) return unauthorized();

  if (!request.headers.get('content-type')?.startsWith('application/json'))
    return Response.json({ error: 'Send JSON.' }, { status: 415 });
  const body = await request.json().catch(() => null);
  if (!Number.isInteger(body?.booking_id) || !['checkout', 'verify'].includes(body.action))
    return Response.json({ error: 'Choose a valid booking.' }, { status: 400 });
  const keyId = process.env.RAZORPAY_KEY_ID;
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId?.startsWith('rzp_test_') || !secret)
    return Response.json({ error: 'Set your Razorpay test keys in .env.local and restart InstiBus.' }, { status: 503 });
  const credentials = Buffer.from(keyId + ':' + secret).toString('base64');
  let client;
  try {
    client = await pool.connect();
    await client.query('BEGIN');
    const { rows: [booking] } = await client.query(
      `SELECT b.booking_id, b.razorpay_order_id, b.checkout_amount_paise, (r.fare * 100)::int AS fare_paise
       FROM transit.active_bookings b JOIN public.trip_schedule t USING (trip_id) JOIN public.route r USING (route_id)
       WHERE b.booking_id = $1 AND b.user_id = $2 FOR UPDATE OF b`, [body.booking_id, userId]);
    if (!booking) throw new PaymentError('Booking not found for this passenger.', 404);
    const cancellation = await client.query('SELECT 1 FROM transit.booking_cancellations WHERE booking_id=$1', [body.booking_id]);
    if (cancellation.rowCount) throw new PaymentError('This booking was cancelled.', 409);
    if (body.action === 'verify') verifySignature(booking, body, secret);
    const paid = await client.query('SELECT razorpay_payment_id FROM transit.payments WHERE booking_id = $1', [body.booking_id]);
    let result;
    if (paid.rowCount) {
      if (body.action === 'verify' && paid.rows[0].razorpay_payment_id !== body.razorpay_payment_id)
        throw new PaymentError('Another payment is already recorded for this booking.', 409);
      result = { state: 'paid' };
    } else if (body.action === 'checkout') {
      result = await checkout(client, booking, credentials, keyId);
    } else {
      const payment = await razorpay('payments/' + body.razorpay_payment_id, credentials);
      if (payment.id !== body.razorpay_payment_id || payment.order_id !== booking.razorpay_order_id)
        throw new PaymentError('This payment belongs to a different order.', 409);
      result = payment.status === 'authorized' ? { state: 'pending' } : await recordCapture(client, booking, payment);
    }
    await client.query('COMMIT');
    return Response.json(result);
  } catch (error) {
    if (client) await client.query('ROLLBACK');
    if (error instanceof PaymentError) return Response.json({ error: error.message }, { status: error.status });
    console.error('Payment operation failed', error.code || error.name);
    return Response.json({ error: error.code === '42703' ? 'Run database/payment-gateway.sql in instibus first.' : 'Could not confirm the payment. Retry to check its status.' }, { status: 503 });
  } finally {
    client?.release();
  }
}
