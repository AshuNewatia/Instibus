import pool from '../../../lib/db';
import { getUserId, unauthorized } from '../../../lib/session';

export async function GET() {
  const userId = await getUserId();
  if (!userId) return unauthorized();
  try {
    const { rows } = await pool.query(`SELECT w.waitlist_id, w.queue_no, t.day_of_week, t.dept_time,
      r.origin, r.destination FROM public.waitlist w JOIN public.trip_schedule t USING (trip_id)
      JOIN public.route r USING (route_id) WHERE w.user_id = $1 AND w.activated_booking_id IS NULL
      ORDER BY w.created_at, w.waitlist_id`, [userId]);
    return Response.json(rows);
  } catch (error) { console.error('Waitlist lookup', error); return Response.json({ error: 'Could not load waitlist. Run database/waitlist-activation.sql.' }, { status: 500 }); }
}

export async function POST(request) {
  const userId = await getUserId();
  if (!userId) return unauthorized();
  const { schedule_id } = await request.json().catch(() => ({})) || {};
  if (!Number.isSafeInteger(schedule_id) || schedule_id < 1) return Response.json({ error: 'Choose a valid trip.' }, { status: 400 });
  let client;
  try {
    client = await pool.connect(); await client.query('BEGIN');
    const { rows: [trip] } = await client.query('SELECT available_seats FROM public.trip_schedule WHERE trip_id = $1 FOR UPDATE', [schedule_id]);
    if (!trip) { await client.query('ROLLBACK'); return Response.json({ error: 'Trip not found.' }, { status: 404 }); }
    if (trip.available_seats > 0) { await client.query('ROLLBACK'); return Response.json({ error: 'Seats are still available. Please book a seat instead.' }, { status: 409 }); }
    await client.query('LOCK TABLE public.waitlist IN SHARE ROW EXCLUSIVE MODE');
    const { rows: [entry] } = await client.query(`INSERT INTO public.waitlist (waitlist_id, queue_no, user_id, trip_id)
      SELECT (SELECT COALESCE(MAX(waitlist_id),0)+1 FROM public.waitlist),
        (SELECT COALESCE(MAX(queue_no),0)+1 FROM public.waitlist WHERE trip_id=$1), $2, $1 RETURNING waitlist_id, queue_no`, [schedule_id, userId]);
    await client.query('COMMIT'); return Response.json(entry, { status: 201 });
  } catch (error) {
    if (client) await client.query('ROLLBACK');
    console.error('Waitlist join', error.code || error.name);
    return Response.json({ error: error.code === '23505' ? 'You are already on this waitlist.' : 'Could not join the waitlist. Check database setup.' }, { status: error.code === '23505' ? 409 : 500 });
  } finally { client?.release(); }
}
