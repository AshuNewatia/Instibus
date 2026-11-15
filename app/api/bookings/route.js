import pool from '../../../lib/db';
import { getUserId, unauthorized } from '../../../lib/session';

export async function GET() {
  const userId = await getUserId();
  if (!userId) return unauthorized();
  try {
    const { rows } = await pool.query(`SELECT b.booking_id, to_char(b.travel_date,'YYYY-MM-DD') AS travel_date,
      (b.travel_date+t.dept_time > now() AT TIME ZONE 'Asia/Kolkata') AS can_cancel,
      r.origin, r.destination, t.day_of_week, t.dept_time, r.fare, p.amount AS paid
      FROM transit.active_bookings b JOIN public.trip_schedule t ON t.trip_id=b.trip_id
      JOIN public.route r ON r.route_id=t.route_id LEFT JOIN transit.payments p ON p.booking_id=b.booking_id
      WHERE b.user_id=$1 ORDER BY b.booked_at DESC, b.booking_id DESC`, [userId]);
    return Response.json(rows);
  } catch (error) { console.error('Booking lookup', error); return Response.json({error:'Could not load bookings.'}, {status:500}); }
}
// Bookings are now created only by /api/payments/verify after a successful Razorpay payment.
// This route no longer creates anything, otherwise a client could skip payment.
export async function POST() {
  return Response.json({ error: 'Use the payment flow to book a seat.' }, { status: 410 });
}

export async function DELETE(request) {
  const userId = await getUserId();
  if (!userId) return unauthorized();
  const body = await request.json().catch(() => null);
  if (!Number.isSafeInteger(body?.booking_id) || body.booking_id < 1)
    return Response.json({ error: 'Choose a valid booking.' }, { status: 400 });
  let client;
  try {
    client = await pool.connect();
    await client.query('BEGIN');
    // Same trip-first locking order as payment verification and waitlist allocation.
    const { rows: [trip] } = await client.query(`SELECT t.trip_id FROM public.trip_schedule t
      JOIN transit.bookings b USING(trip_id) WHERE b.booking_id=$1 AND b.user_id=$2 FOR UPDATE OF t`, [body.booking_id, userId]);
    if (!trip) { await client.query('ROLLBACK'); return Response.json({ error: 'Booking not found.' }, { status: 404 }); }
    const { rows: [booking] } = await client.query(`SELECT b.booking_id,
      b.travel_date+t.dept_time > clock_timestamp() AT TIME ZONE 'Asia/Kolkata' AS can_cancel,
      b.user_id
      FROM transit.active_bookings b JOIN public.trip_schedule t USING(trip_id)
      WHERE b.booking_id=$1 AND b.user_id=$2`, [body.booking_id, userId]);
    if (!booking) { await client.query('COMMIT'); return Response.json({ message: 'Booking already cancelled.' }); }
    if (!booking.can_cancel) {
      await client.query('ROLLBACK');
      return Response.json({ error: 'Only dated bookings before departure can be cancelled.' }, { status: 409 });
    }
    // Serialize against the legacy payment endpoint, which locks the booking row.
    await client.query('SELECT booking_id FROM transit.bookings WHERE booking_id=$1 FOR UPDATE', [body.booking_id]);
    const paid = await client.query('SELECT 1 FROM transit.payments WHERE booking_id=$1', [body.booking_id]);
    await client.query(`INSERT INTO transit.booking_cancellations(booking_id,refund_status) VALUES($1,$2)`,
      [body.booking_id, paid.rowCount ? 'pending_review' : 'not_required']);
    await client.query('COMMIT');
    return Response.json({ message: paid.rowCount
      ? 'Booking cancelled. Your refund is pending support review; no automatic refund has been issued.'
      : 'Booking cancelled. Your seat is available again.' });
  } catch (error) {
    if (client) await client.query('ROLLBACK').catch(() => {});
    console.error('Cancellation failed', error);
    return Response.json({ error: 'Could not cancel this booking. Please retry.' }, { status: 500 });
  } finally { client?.release(); }
}
