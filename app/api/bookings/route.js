import pool from '../../../lib/db';
import { getUserId, unauthorized } from '../../../lib/session';

export async function GET() {
  const userId = await getUserId();
  if (!userId) return unauthorized();

  try {
    const { rows } = await pool.query(
      `SELECT b.booking_id, r.origin, r.destination, t.day_of_week,
              t.dept_time, r.fare, p.amount AS paid
       FROM transit.bookings b
       JOIN public.trip_schedule t ON t.trip_id = b.trip_id
       JOIN public.route r ON r.route_id = t.route_id
       LEFT JOIN transit.payments p ON p.booking_id = b.booking_id
       WHERE b.user_id = $1 ORDER BY b.booked_at DESC, b.booking_id DESC`, [userId]);
    return Response.json(rows);
  } catch (error) {
    console.error('Booking lookup', error);
    return Response.json({ error: 'Could not load bookings. Check the transit schema.' }, { status: 500 });
  }
}

export async function POST(request) {
  const userId = await getUserId();
  if (!userId) return unauthorized();

  const { schedule_id, seat_count } = await request.json().catch(() => ({})) || {};
  if (!Number.isInteger(schedule_id) || !Number.isInteger(seat_count) || seat_count < 1 || seat_count > 5)
    return Response.json({ error: 'Choose a trip and 1 to 5 seats.' }, { status: 400 });

  let client;
  try {
    client = await pool.connect();
    await client.query('BEGIN');
    const { rows: [user] } = await client.query(
      'SELECT user_name, roll_no FROM public."User" WHERE user_id = $1', [userId]);
    const { rows: [trip] } = await client.query(
      `SELECT t.available_seats, t.dept_time AS departure_time, b.bus_no AS bus_number,
              r.origin AS route_from, r.destination AS route_to
       FROM public.trip_schedule t JOIN public.bus b USING (bus_id)
       JOIN public.route r USING (route_id) WHERE t.trip_id = $1 FOR UPDATE OF t`, [schedule_id]);
    if (!user || !trip || trip.available_seats < seat_count) {
      await client.query('ROLLBACK');
      const message = !user ? 'Your account was not found.' : !trip ? 'Trip missing.' : 'There are too few seats left.';
      return Response.json({ error: message }, { status: !user || !trip ? 404 : 409 });
    }
    await client.query('UPDATE public.trip_schedule SET available_seats = available_seats - $1 WHERE trip_id = $2', [seat_count, schedule_id]);

    // The supplied schema uses integer keys without defaults. Serialize allocation
    // with other writers and create one booking per seat.
    await client.query('LOCK TABLE transit.bookings IN SHARE ROW EXCLUSIVE MODE');
    const { rows: seats } = await client.query(
      `INSERT INTO transit.bookings (booking_id, user_id, trip_id)
       SELECT base.last_id + n, $1, $2
       FROM (SELECT COALESCE(MAX(booking_id), 0) AS last_id FROM transit.bookings) base
       CROSS JOIN generate_series(1, $3::int) AS n RETURNING booking_id`, [userId, schedule_id, seat_count]);
    await client.query('COMMIT');
    return Response.json({ schedule: trip, booking: {
      booking_code: seats.map(row => 'IB-' + row.booking_id).join(', '),
      passenger_name: user.user_name, passenger_id: user.roll_no, seat_count
    } }, { status: 201 });
  } catch (error) {
    if (client) await client.query('ROLLBACK');
    console.error('Booking failed', error);
    const limit = error.code === '23514';
    return Response.json({ error: limit ? 'This database requires at least one seat to remain. Choose fewer seats or another trip.' : 'Could not save the booking.' }, { status: limit ? 409 : 500 });
  } finally {
    client?.release();
  }
}
