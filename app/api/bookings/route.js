import pool from '../../../lib/db';
import { getUserId, unauthorized } from '../../../lib/session';

export async function GET() {
  const userId = await getUserId();
  if (!userId) return unauthorized();
  try {
    const { rows } = await pool.query(`SELECT b.booking_id, to_char(b.travel_date,'YYYY-MM-DD') AS travel_date,
      r.origin, r.destination, t.day_of_week, t.dept_time, r.fare, p.amount AS paid
      FROM transit.bookings b JOIN public.trip_schedule t ON t.trip_id=b.trip_id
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
