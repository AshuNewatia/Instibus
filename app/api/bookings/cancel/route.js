import pool from '../../../../lib/db';
import { getUserId, unauthorized } from '../../../../lib/session';
import { fetchOrderPayments } from '../../../../lib/razorpay';

class CancelError extends Error {
  constructor(message, status) { super(message); this.status = status; }
}

// Cancels one of the signed-in passenger's own bookings, before departure. No fee yet.
// The booking row is removed (so every seat count is automatically right and the seat goes back
// to the waitlist first, see lib/seats.js) and archived in transit.cancelled_bookings.
// No money is moved: a paid booking is recorded as refund_status = 'pending'.
export async function POST(request) {
  const userId = await getUserId();
  if (!userId) return unauthorized();

  const { booking_id } = await request.json().catch(() => ({})) || {};
  if (!Number.isSafeInteger(booking_id) || booking_id < 1)
    return Response.json({ error: 'Choose a booking to cancel.' }, { status: 400 });

  let client;
  try {
    client = await pool.connect();
    await client.query('BEGIN');

    // Same lock order as booking confirmation: trip row first, then the booking.
    const { rows: [own] } = await client.query(
      'SELECT trip_id FROM transit.bookings WHERE booking_id = $1 AND user_id = $2', [booking_id, userId]);
    if (!own) throw new CancelError('Booking not found.', 404);
    await client.query('SELECT 1 FROM public.trip_schedule WHERE trip_id = $1 FOR UPDATE', [own.trip_id]);

    const { rows: [booking] } = await client.query(
      `SELECT b.booking_id, b.trip_id, b.booked_at, b.razorpay_order_id,
              to_char(b.travel_date, 'YYYY-MM-DD') AS travel_date,
              (b.travel_date + t.dept_time) > (NOW() AT TIME ZONE 'Asia/Kolkata') AS upcoming
         FROM transit.bookings b JOIN public.trip_schedule t USING (trip_id)
        WHERE b.booking_id = $1 AND b.user_id = $2 FOR UPDATE OF b`, [booking_id, userId]);
    if (!booking) throw new CancelError('Booking not found.', 404);
    if (!booking.travel_date)
      throw new CancelError('This older booking has no travel date and cannot be cancelled here. Please contact support.', 409);
    if (!booking.upcoming) throw new CancelError('This trip has already departed and cannot be cancelled.', 409);

    const { rows: [payment] } = await client.query(
      'SELECT amount, razorpay_payment_id, razorpay_order_id FROM transit.payments WHERE booking_id = $1', [booking_id]);

    // An unpaid booking may have a checkout open. Never delete it while a payment is in flight or
    // captured, or the passenger could be charged for a seat that no longer exists.
    if (!payment && booking.razorpay_order_id) {
      let history;
      try { history = await fetchOrderPayments(booking.razorpay_order_id); }
      catch (error) {
        console.error('Cancel: payment status check failed', error);
        throw new CancelError('Could not check this booking\u2019s payment status. Please try again in a moment.', 502);
      }
      if (history.items?.some(item => ['captured', 'authorized'].includes(item.status)))
        throw new CancelError('A payment for this booking is being processed. Refresh in a minute and try again.', 409);
    }

    await client.query(
      `INSERT INTO transit.cancelled_bookings
         (booking_id, user_id, trip_id, travel_date, booked_at, amount_paid,
          razorpay_order_id, razorpay_payment_id, refund_status)
       VALUES ($1, $2, $3, $4::date, $5, $6, $7, $8, $9)`,
      [booking.booking_id, userId, booking.trip_id, booking.travel_date, booking.booked_at,
       payment ? payment.amount : null,
       booking.razorpay_order_id ?? payment?.razorpay_order_id ?? null,
       payment?.razorpay_payment_id ?? null,
       payment ? 'pending' : 'not_applicable']);

    // payments and waitlist rows reference the booking, so they go first.
    await client.query('DELETE FROM transit.payments WHERE booking_id = $1', [booking_id]);
    await client.query('DELETE FROM public.waitlist WHERE activated_booking_id = $1', [booking_id]);
    await client.query('DELETE FROM transit.bookings WHERE booking_id = $1', [booking_id]);

    await client.query('COMMIT');
    return Response.json({
      cancelled: true,
      refund_pending: Boolean(payment),
      amount_paid: payment ? payment.amount : null,
    });
  } catch (error) {
    if (client) await client.query('ROLLBACK').catch(() => {});
    if (error instanceof CancelError) return Response.json({ error: error.message }, { status: error.status });
    console.error('Cancel failed', error);
    return Response.json({
      error: error.code === '42P01' ? 'Run database/booking-cancellation.sql first.' : 'Could not cancel the booking.',
    }, { status: 500 });
  } finally { client?.release(); }
}
