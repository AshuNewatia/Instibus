import pool from '@/lib/db';
import { getUserId, unauthorized } from '@/lib/session';

export async function GET() {
  if (!(await getUserId())) return unauthorized();
  try {
    await pool.query(`DELETE FROM transit.seat_announcements a USING public.trip_schedule t
      WHERE t.trip_id=a.trip_id AND a.travel_date+t.dept_time <= now() AT TIME ZONE 'Asia/Kolkata'`);
    const { rows } = await pool.query(`SELECT a.trip_id, to_char(a.travel_date,'YYYY-MM-DD') AS travel_date,
      LEAST(a.seats, GREATEST(0,b.capacity-(SELECT count(*) FROM transit.active_bookings bk
        WHERE bk.trip_id=a.trip_id AND bk.travel_date=a.travel_date)))::int AS seats,
      a.version::text, a.updated_at, t.dept_time AS departure_time,
      to_char(a.travel_date,'YYYY-MM-DD') || 'T' || t.dept_time || '+05:30' AS departure_at,
      r.origin, r.destination, b.bus_no
      FROM transit.seat_announcements a JOIN public.trip_schedule t USING(trip_id)
      JOIN public.route r USING(route_id) JOIN public.bus b USING(bus_id)
      WHERE a.travel_date+t.dept_time > now() AT TIME ZONE 'Asia/Kolkata'
      ORDER BY a.travel_date,t.dept_time,a.trip_id`);
    return Response.json(rows.filter(row => row.seats > 0), { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    console.error('Announcement lookup failed', error);
    return Response.json({ error: 'Could not load announcements. Check the announcements migration.' }, { status: 503 });
  }
}
