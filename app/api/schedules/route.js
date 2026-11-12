import { getUserId, unauthorized } from '../../../lib/session';
import pool from '../../../lib/db';

export async function GET(request) {
  if (!(await getUserId())) return unauthorized();

  const params = new URL(request.url).searchParams;

  try {
    const { rows } = await pool.query(
      `SELECT
         t.trip_id AS id,
         t.day_of_week,
         t.dept_time AS departure_time,
         t.available_seats,

         (
           SELECT COUNT(*)::int
           FROM public.waitlist w
           WHERE w.trip_id = t.trip_id
             AND w.activated_booking_id IS NULL
         ) AS waiting_count,

         b.bus_no AS bus_number,
         r.origin AS route_from,
         r.destination AS route_to,
         r.fare,
         d.d_name AS driver_name,

         ARRAY(
           SELECT s.stop_name
           FROM public.stop_order o
           JOIN public.stops s ON s.stop_id = o.stop_id
           WHERE o.route_id = r.route_id
           ORDER BY o.sequence_no
         ) AS stops

       FROM public.trip_schedule t
       JOIN public.bus b ON b.bus_id = t.bus_id
       JOIN public.route r ON r.route_id = t.route_id
       JOIN public.driver d ON d.d_id = t.d_id

       WHERE r.origin ILIKE $1
         AND r.destination ILIKE $2

       ORDER BY t.dept_time, t.trip_id`,
      [
        '%' + (params.get('from') || '').trim() + '%',
        '%' + (params.get('to') || '').trim() + '%',
      ]
    );

    return Response.json(rows);
  } catch (error) {
    console.error('Timetable lookup', error);

    return Response.json(
      { error: 'Could not load trips. Check the database connection.' },
      { status: 500 }
    );
  }
}