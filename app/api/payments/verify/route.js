import pool from '../../../../lib/db';
import { getUserId, unauthorized } from '../../../../lib/session';
import { fetchOrder, refundPayment, verifySignature } from '../../../../lib/razorpay';
import { seatState } from '../../../../lib/seats';

async function confirmation(client, bookingId) {
  const { rows: [row] } = await client.query(
    `SELECT b.booking_id, to_char(b.travel_date,'YYYY-MM-DD') AS travel_date, t.dept_time AS departure_time,
            bus.bus_no AS bus_number, r.origin AS route_from, r.destination AS route_to,
            u.user_name, u.roll_no
       FROM transit.bookings b JOIN public.trip_schedule t ON t.trip_id=b.trip_id
       JOIN public.bus bus USING(bus_id) JOIN public.route r ON r.route_id=t.route_id
       JOIN public."User" u ON u.user_id=b.user_id WHERE b.booking_id=$1`, [bookingId]);
  return {
    schedule: { departure_time: row.departure_time, bus_number: row.bus_number, route_from: row.route_from,
                route_to: row.route_to, travel_date: row.travel_date },
    booking: { booking_code: 'IB-' + row.booking_id, passenger_name: row.user_name, passenger_id: row.roll_no, seat_count: 1 },
  };
}

// Payment succeeded in Razorpay but we cannot give a seat: refund in full automatically.
async function refundAndReject(paymentId, orderId, message, status) {
  try { await refundPayment(paymentId, { notes: { reason: 'auto-refund: seat unavailable', order_id: orderId } }); }
  catch (e) {
    console.error('AUTO-REFUND FAILED - refund manually', { paymentId, orderId }, e);
    return Response.json({ error: message + ' We could not start the refund automatically; support will refund you.' }, { status });
  }
  return Response.json({ error: message + ' Your payment has been refunded.' }, { status });
}

// Steps 3-4: the booking and the payment row are created only here, only after the
// signature proves Razorpay really captured the payment.
export async function POST(request) {
  const userId = await getUserId();
  if (!userId) return unauthorized();
  const { razorpay_order_id: orderId, razorpay_payment_id: paymentId, razorpay_signature: signature } =
    await request.json().catch(() => ({})) || {};
  if ([orderId, paymentId, signature].some(v => typeof v !== 'string' || !v))
    return Response.json({ error: 'Missing payment details.' }, { status: 400 });
  if (!verifySignature(orderId, paymentId, signature))
    return Response.json({ error: 'Payment could not be verified.' }, { status: 400 });

  let order;
  try { order = await fetchOrder(orderId); }
  catch (e) { console.error('Order lookup failed', e); return Response.json({ error: 'Could not confirm payment. Do not pay again; check My Bookings shortly.' }, { status: 502 }); }
  if (String(order.notes?.user_id) !== String(userId))
    return Response.json({ error: 'This payment belongs to a different account.' }, { status: 403 });
  const scheduleId = Number(order.notes.schedule_id), travelDate = order.notes.travel_date;
  const amount = Number(order.amount) / 100;

  let client, outcome;
  try {
    client = await pool.connect(); await client.query('BEGIN');
    // Serialises concurrent verifications for the same trip, so the last seat can't be double-sold.
    await client.query('SELECT 1 FROM public.trip_schedule WHERE trip_id=$1 FOR UPDATE', [scheduleId]);

    const { rows: [done] } = await client.query(
      'SELECT booking_id FROM transit.payments WHERE razorpay_order_id=$1', [orderId]);
    if (done) { // retry / double-submit: return the same booking
      const cancelled = await client.query('SELECT 1 FROM transit.booking_cancellations WHERE booking_id=$1', [done.booking_id]);
      if (cancelled.rowCount) {
        await client.query('COMMIT');
        return Response.json({ error: 'This booking was cancelled. Any refund is handled separately.' }, { status: 409 });
      }
      const body = await confirmation(client, done.booking_id);
      await client.query('COMMIT'); return Response.json(body);
    }
<<<<<<< Updated upstream
    const seats = await seatState(client, scheduleId, travelDate, userId);
    const { rows: mine } = await client.query(
      'SELECT 1 FROM transit.bookings WHERE trip_id=$1 AND travel_date=$2 AND user_id=$3', [scheduleId, travelDate, userId]);

    if (!seats) outcome = ['This trip no longer exists.', 404];
=======
    const { rows: [trip] } = await client.query(
      `SELECT b.capacity, $2::date+t.dept_time > clock_timestamp() AT TIME ZONE 'Asia/Kolkata' AS before_departure
       FROM public.trip_schedule t JOIN public.bus b USING(bus_id) WHERE t.trip_id=$1`, [scheduleId, travelDate]);
    const { rows: mine } = await client.query(
      'SELECT 1 FROM transit.active_bookings WHERE trip_id=$1 AND travel_date=$2 AND user_id=$3', [scheduleId, travelDate, userId]);
    const { rows: [count] } = await client.query(
      'SELECT COUNT(*)::int AS booked FROM transit.active_bookings WHERE trip_id=$1 AND travel_date=$2', [scheduleId, travelDate]);

    if (!trip) outcome = ['This trip no longer exists.', 404];
    else if (!trip.before_departure) outcome = ['This bus has already departed.', 409];
>>>>>>> Stashed changes
    else if (mine.length) outcome = ['You already have a reservation for this trip and date.', 409];
    else if (!seats.canBook) outcome = [seats.onWaitlist ? 'The seat was taken by another waitlisted passenger while you were paying.'
                                                        : 'The last seat was taken while you were paying.', 409];

    if (outcome) { await client.query('ROLLBACK'); }
    else {
      await client.query('LOCK TABLE transit.bookings IN SHARE ROW EXCLUSIVE MODE');
      await client.query('LOCK TABLE transit.payments IN SHARE ROW EXCLUSIVE MODE');
      const { rows: [bk] } = await client.query(
        `INSERT INTO transit.bookings (booking_id,user_id,trip_id,travel_date)
         SELECT COALESCE(MAX(booking_id),0)+1,$1,$2,$3::date FROM transit.bookings RETURNING booking_id`,
        [userId, scheduleId, travelDate]);
      // payment_id is NOT NULL with no default in this schema, so allocate it the same way as booking_id.
      await client.query(
        `INSERT INTO transit.payments (payment_id, booking_id, amount, razorpay_order_id, razorpay_payment_id)
         SELECT COALESCE(MAX(payment_id),0)+1,$1,$2,$3,$4 FROM transit.payments`,
        [bk.booking_id, amount, orderId, paymentId]);
      // A waitlisted passenger who has now paid is no longer waiting.
      if (seats.waitlistId) await client.query('UPDATE public.waitlist SET activated_booking_id=$1 WHERE waitlist_id=$2', [bk.booking_id, seats.waitlistId]);
      const body = await confirmation(client, bk.booking_id);
      await client.query('COMMIT');
      return Response.json(body, { status: 201 });
    }
  } catch (error) {
    if (client) await client.query('ROLLBACK').catch(() => {});
    console.error('Booking confirmation failed', error);
    // Nothing was committed, so the user has been charged with no ticket: refund automatically.
    return refundAndReject(paymentId, orderId, 'We could not save your booking.', 500);
  } finally { client?.release(); }
  return refundAndReject(paymentId, orderId, outcome[0], outcome[1]);
}
