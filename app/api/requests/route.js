import pool from '../../../lib/db';
import { getUserId, unauthorized } from '../../../lib/session';

export async function GET() {
  const userId = await getUserId();
  if (!userId) return unauthorized();

  try {
    const { rows } = await pool.query(
      `SELECT request_id, req_location, total_req, status, trip_id,
              to_char(date_and_time, 'DD Mon YYYY HH24:MI') AS requested_time
       FROM public.request WHERE user_id = $1 ORDER BY request_id DESC`, [userId]);
    return Response.json(rows);
  } catch (error) {
    console.error('Request lookup', error);
    return Response.json({ error: 'Could not load trip requests.' }, { status: 500 });
  }
}

export async function POST(request) {
  const userId = await getUserId();
  if (!userId) return unauthorized();

  const data = await request.json().catch(() => null);
  if (!data || typeof data.req_location !== 'string' || !data.req_location.trim() ||
      data.req_location.trim().length > 100 || !Number.isInteger(data.total_req) || data.total_req < 1 ||
      !Number.isInteger(data.trip_id) || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(data.date_and_time))
    return Response.json({ error: 'Choose a trip, location, date, time and positive headcount.' }, { status: 400 });

  let client;
  try {
    client = await pool.connect();
    await client.query('BEGIN');
    await client.query('LOCK TABLE public.request IN SHARE ROW EXCLUSIVE MODE');
    const { rows: [row] } = await client.query(
      `INSERT INTO public.request (request_id, req_location, total_req, date_and_time, user_id, trip_id)
       SELECT COALESCE(MAX(request_id), 0) + 1, $1, $2, $3, $4, $5 FROM public.request
       RETURNING request_id, status`,
      [data.req_location.trim(), data.total_req, data.date_and_time, userId, data.trip_id]);
    await client.query('COMMIT');
    return Response.json(row, { status: 201 });
  } catch (error) {
    if (client) await client.query('ROLLBACK');
    console.error('Request failed', error);
    return Response.json({ error: 'Could not save the request. Check the trip, passenger and date.' }, { status: 400 });
  } finally {
    client?.release();
  }
}
