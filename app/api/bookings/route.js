import pool from '../../../lib/db';
import { getUserId, unauthorized } from '../../../lib/session';
import { validateTripDate } from '../../../lib/travel-date';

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
export async function POST(request) {
  const userId = await getUserId();
  if (!userId) return unauthorized();
  const { schedule_id, seat_count, travel_date } = await request.json().catch(() => ({})) || {};
  if (!Number.isSafeInteger(schedule_id) || schedule_id < 1 || !Number.isInteger(seat_count) || seat_count < 1 || seat_count > 5)
    return Response.json({error:'Choose a trip and 1 to 5 seats.'}, {status:400});
  let client;
  try {
    client = await pool.connect(); await client.query('BEGIN');
    const {rows:[trip]} = await client.query(`SELECT t.dept_time AS departure_time, b.bus_no AS bus_number,
      b.capacity, r.origin AS route_from, r.destination AS route_to FROM public.trip_schedule t
      JOIN public.bus b USING(bus_id) JOIN public.route r USING(route_id) WHERE t.trip_id=$1 FOR UPDATE OF t`, [schedule_id]);
    if (!trip || !(await validateTripDate(client, schedule_id, travel_date))) {
      await client.query('ROLLBACK'); return Response.json({error:'This trip is unavailable on the selected date.'}, {status:400});
    }
    const {rows:[user]} = await client.query('SELECT user_name, roll_no FROM public."User" WHERE user_id=$1', [userId]);
    if (!user) { await client.query('ROLLBACK'); return Response.json({error:'Account not found.'}, {status:404}); }
    const {rows:[count]} = await client.query('SELECT COUNT(*)::int AS booked FROM transit.bookings WHERE trip_id=$1 AND travel_date=$2', [schedule_id,travel_date]);
    if (Number(count.booked) + seat_count > Number(trip.capacity)) {
      await client.query('ROLLBACK'); return Response.json({error:'There are too few seats left for this date. Refresh and try again.'}, {status:409});
    }
    await client.query('LOCK TABLE transit.bookings IN SHARE ROW EXCLUSIVE MODE');
    const {rows:seats} = await client.query(`INSERT INTO transit.bookings (booking_id,user_id,trip_id,travel_date)
      SELECT base.last_id+n,$1,$2,$4::date FROM (SELECT COALESCE(MAX(booking_id),0) AS last_id FROM transit.bookings) base
      CROSS JOIN generate_series(1,$3::int) AS n RETURNING booking_id`, [userId,schedule_id,seat_count,travel_date]);
    await client.query('COMMIT');
    return Response.json({schedule:{...trip,travel_date},booking:{booking_code:seats.map(row=>'IB-'+row.booking_id).join(', '),passenger_name:user.user_name,passenger_id:user.roll_no,seat_count}}, {status:201});
  } catch(error) { if(client) await client.query('ROLLBACK').catch(()=>{}); console.error('Booking failed',error); return Response.json({error:'Could not save booking.'},{status:500}); }
  finally {client?.release();}
}
