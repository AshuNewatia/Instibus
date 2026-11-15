import 'server-only';
import type { DatabaseClient } from '@/lib/db';
import type { AdminResource } from '@/types/admin';
import { adminSections } from './resources';
import { AdminError, recordId, validateFields } from './validation';
import { assertNoScheduleConflict } from './scheduling';
import { validateTripDate } from '@/lib/travel-date';

type Pool = { connect(): Promise<DatabaseClient>; query: DatabaseClient['query'] };
// No user-provided table names, column names or SQL fragments are accepted.
const tables = {
  buses: ['public.bus', 'bus_id'], drivers: ['public.driver', 'd_id'],
  routes: ['public.route', 'route_id'], trips: ['public.trip_schedule', 'trip_id'],
} as const;
const lists: Record<AdminResource, string> = {
  transactionLogs: `SELECT l.id, l.occurred_at, l.event,
    COALESCE(l.details->>'booking_id', b.booking_id::text) AS booking_id,
    COALESCE(l.details->>'user_id', b.user_id::text) AS user_id,
    COALESCE(l.details->>'trip_id', b.trip_id::text) AS trip_id,
    l.details->>'amount' AS amount, l.details->>'refund_status' AS refund_status, l.details
    FROM transit.transaction_log l
    LEFT JOIN transit.bookings b ON b.booking_id::text=l.details->>'booking_id'
    ORDER BY l.id DESC`,
  buses: 'SELECT bus_id, bus_no, capacity FROM public.bus ORDER BY bus_id',
  drivers: 'SELECT d_id, d_name, license_no, phone_no FROM public.driver ORDER BY d_id',
  routes: 'SELECT route_id, origin, destination, fare FROM public.route ORDER BY route_id',
  trips: `SELECT t.trip_id, t.bus_id, t.route_id, t.d_id, t.day_of_week, t.dept_time, t.available_seats, to_char(t.service_date,'YYYY-MM-DD') AS service_date,
    b.bus_no, r.origin, r.destination, d.d_name,
    (SELECT COUNT(*)::int FROM public.waitlist w WHERE w.trip_id = t.trip_id AND w.activated_booking_id IS NULL) AS waiting_count FROM public.trip_schedule t
    JOIN public.bus b USING(bus_id) JOIN public.route r USING(route_id) JOIN public.driver d USING(d_id) ORDER BY t.trip_id`,
  passengers: 'SELECT user_id, user_name, roll_no, email, year FROM public."User" ORDER BY user_id',
  stops: 'SELECT stop_id, stop_name, distance FROM public.stops ORDER BY stop_id',
  stopOrder: `SELECT o.route_id, o.sequence_no, o.stop_id, s.stop_name FROM public.stop_order o
    JOIN public.stops s USING(stop_id) ORDER BY o.route_id, o.sequence_no`,
  bookings: `SELECT b.booking_id, b.booked_at, b.user_id, u.user_name, u.roll_no, b.trip_id,
    r.origin, r.destination, t.day_of_week, t.dept_time, to_char(b.travel_date,'YYYY-MM-DD') AS travel_date, r.fare, p.amount AS paid
    FROM transit.bookings b JOIN public."User" u USING(user_id)
    JOIN public.trip_schedule t USING(trip_id) JOIN public.route r USING(route_id)
    LEFT JOIN transit.payments p USING(booking_id) ORDER BY b.booking_id DESC`,
  payments: `SELECT p.payment_id, p.booking_id, p.amount, u.user_name, b.trip_id
    FROM transit.payments p JOIN transit.bookings b USING(booking_id)
    JOIN public."User" u USING(user_id) ORDER BY p.payment_id DESC`,
  cancellations: `SELECT c.booking_id, b.user_id, u.user_name, b.trip_id,
    to_char(b.travel_date,'YYYY-MM-DD') AS travel_date,
    to_char(c.cancelled_at AT TIME ZONE 'Asia/Kolkata','YYYY-MM-DD HH24:MI') AS cancelled_at,
    p.amount AS amount_paid, c.refund_status
    FROM transit.booking_cancellations c JOIN transit.bookings b USING(booking_id)
    JOIN public."User" u ON u.user_id=b.user_id
    LEFT JOIN transit.payments p USING(booking_id) ORDER BY c.cancelled_at DESC`,
  requests: `SELECT q.request_id, q.req_location, q.total_req, q.date_and_time, q.status, q.trip_id,
    u.user_name, r.origin, r.destination FROM public.request q
    JOIN public."User" u USING(user_id) JOIN public.trip_schedule t USING(trip_id)
    JOIN public.route r USING(route_id) ORDER BY q.request_id DESC`,
  waitlist: `SELECT w.waitlist_id, w.created_at, w.queue_no, w.user_id, w.trip_id, u.user_name,
    r.origin, r.destination, to_char(w.travel_date,'YYYY-MM-DD') AS travel_date, COUNT(*) OVER (PARTITION BY w.trip_id, w.travel_date)::int AS waiting_count FROM public.waitlist w
    JOIN public."User" u USING(user_id) JOIN public.trip_schedule t USING(trip_id)
    JOIN public.route r USING(route_id) WHERE w.activated_booking_id IS NULL ORDER BY w.trip_id, w.queue_no, w.waitlist_id`,
};

export async function readSection(pool: Pool, resource: AdminResource, page: number) {
  if (!Number.isSafeInteger(page) || page < 1 || page > 1000000) throw new AdminError('Invalid page.');
  const { rows } = await pool.query(lists[resource] + ' LIMIT 26 OFFSET $1', [(page - 1) * 25]);
  return { rows: rows.slice(0, 25), hasMore: rows.length > 25 };
}

export async function readSummary(pool: Pool) {
  const { rows: [summary] } = await pool.query(`SELECT
    (SELECT COUNT(*)::int FROM public.trip_schedule) AS trips,
    (SELECT COUNT(*)::int FROM transit.bookings) AS bookings,
    (SELECT COUNT(*)::int FROM public.request WHERE status = 'Pending') AS pending_requests,
    (SELECT COUNT(*)::int FROM public.waitlist WHERE activated_booking_id IS NULL) AS waiting,
    (SELECT COALESCE(SUM(amount),0) FROM transit.payments) AS recorded_payments`);
  return summary;
}

async function allocate(client: DatabaseClient, table: string, id: string, fields: Record<string, string | number>) {
  await client.query(`LOCK TABLE ${table} IN SHARE ROW EXCLUSIVE MODE`);
  const keys = Object.keys(fields);
  const { rows: [row] } = await client.query(
    `INSERT INTO ${table} (${id}, ${keys.join(', ')})
     SELECT COALESCE(MAX(${id}),0) + 1, ${keys.map((_, i) => '$' + (i + 1)).join(', ')} FROM ${table} RETURNING *`, Object.values(fields));
  return row;
}

async function editService(client: DatabaseClient, resource: keyof typeof tables, body: Record<string, unknown>) {
  if (!['create', 'update', 'delete'].includes(String(body.action))) throw new AdminError('Choose a valid action.');
  const [table, idColumn] = tables[resource];
  const id = body.action === 'create' ? null : recordId(body.id);
  const fields = body.action === 'delete' ? null : validateFields(resource, body.fields);
  const expected = body.action === 'update' ? validateFields(resource, body.expected) : null;
  let existing: Record<string, unknown> | undefined;
  if (id) {
    const result = await client.query(`SELECT * FROM ${table} WHERE ${idColumn} = $1 FOR UPDATE`, [id]);
    existing = result.rows[0];
    if (!existing) throw new AdminError('Record no longer exists.', 404);
    if (expected && Object.entries(adminSections[resource].fields!).some(([key, field]) =>
      field.type === 'number' ? Number(existing![key]) !== expected[key] : String(existing![key]) !== String(expected[key])))
      throw new AdminError('This record changed while you were editing. Close the form, refresh and try again.', 409);
  }
  if (body.action === 'delete') {
    await client.query(`DELETE FROM ${table} WHERE ${idColumn} = $1`, [id]);
    return { recordId: id!, result: { ok: true } };
  }
  if (!fields) throw new AdminError('Missing fields.');
  if (resource === 'trips') {
    const { rows: [bus] } = await client.query('SELECT capacity FROM public.bus WHERE bus_id = $1 FOR UPDATE', [fields.bus_id]);
    if (!bus) throw new AdminError('Bus not found.');
    const { rows: [count] } = await client.query('SELECT COUNT(*)::int AS booked FROM transit.active_bookings WHERE trip_id = $1', [id]);
    if (Number(fields.available_seats) > Number(bus.capacity))
      throw new AdminError('Available seats plus bookings exceed this bus capacity.', 409);
    if (Number(count.booked) > 0 && ['bus_id', 'route_id', 'day_of_week', 'dept_time'].some(key => String(existing?.[key]) !== String(fields[key])))
      throw new AdminError('Booked trips cannot change bus, route, day or departure. Create a new trip instead.', 409);
    // A bus or driver may not run two trips at (nearly) the same time. Lock first so two admins can't both pass.
    await client.query('LOCK TABLE public.trip_schedule IN SHARE ROW EXCLUSIVE MODE');
    let serviceDate: string | null = null;
    if (id) {
      const { rows: [own] } = await client.query("SELECT to_char(service_date,'YYYY-MM-DD') AS service_date FROM public.trip_schedule WHERE trip_id = $1", [id]);
      serviceDate = own?.service_date ?? null;
    }
    await assertNoScheduleConflict(client, {
      busId: Number(fields.bus_id), driverId: Number(fields.d_id), deptTime: String(fields.dept_time),
      serviceDate, dayOfWeek: String(fields.day_of_week), excludeTripId: id ?? undefined,
    });
  }
  if (resource === 'buses' && id) {
    const { rows: [maximum] } = await client.query(`SELECT GREATEST(COALESCE((SELECT MAX(t.available_seats) FROM public.trip_schedule t WHERE t.bus_id=$1),0), COALESCE((SELECT MAX(x.booked) FROM (SELECT COUNT(*) AS booked FROM transit.active_bookings b JOIN public.trip_schedule t USING(trip_id) WHERE t.bus_id=$1 AND b.travel_date IS NOT NULL GROUP BY b.trip_id,b.travel_date) x),0)) AS allocated`, [id]);
    if (Number(fields.capacity) < Number(maximum.allocated)) throw new AdminError('Capacity is below the seats allocated to an existing trip.', 409);
  }
  if (resource === 'routes' && id && Object.entries(adminSections.routes.fields!).some(([key, field]) =>
    field.type === 'number' ? Number(existing?.[key]) !== Number(fields[key]) : String(existing?.[key]) !== String(fields[key]))) {
    await client.query('SELECT trip_id FROM public.trip_schedule WHERE route_id = $1 ORDER BY trip_id FOR UPDATE', [id]);
    const { rows: [count] } = await client.query(`SELECT COUNT(*)::int AS booked FROM transit.bookings b
      JOIN public.trip_schedule t USING(trip_id) WHERE t.route_id = $1`, [id]);
    if (Number(count.booked)) throw new AdminError('A route with bookings cannot change its endpoints or fare. Create a new route instead.', 409);
  }
  let row;
  if (!id) row = await allocate(client, table, idColumn, fields);
  else {
    const keys = Object.keys(fields);
    const update = await client.query(`UPDATE ${table} SET ${keys.map((key, i) => key + ' = $' + (i + 1)).join(', ')}
      WHERE ${idColumn} = $${keys.length + 1} RETURNING *`, [...Object.values(fields), id]);
    row = update.rows[0];
  }
  return { recordId: Number(row[idColumn]), result: row };
}

async function decideRequest(client: DatabaseClient, body: Record<string, unknown>) {
  const id = recordId(body.id);
  if (!['approve', 'reject'].includes(String(body.action))) throw new AdminError('Choose Approve or Reject.');
  const { rows: [row] } = await client.query(`UPDATE public.request SET status = $1
    WHERE request_id = $2 AND status = 'Pending' RETURNING request_id, status`, [body.action === 'approve' ? 'Approved' : 'Rejected', id]);
  if (!row) throw new AdminError('Request is missing or has already been reviewed.', 409);
  return { recordId: id, result: row };
}

async function editWaitlist(client: DatabaseClient, body: Record<string, unknown>) {
  if (!['remove', 'promote'].includes(String(body.action))) throw new AdminError('Passengers must join a dated waitlist from the timetable.');
  const id = recordId(body.id);
  const { rows: [entry] } = await client.query("SELECT *, to_char(travel_date,'YYYY-MM-DD') AS date_string FROM public.waitlist WHERE waitlist_id=$1 AND activated_booking_id IS NULL", [id]);
  if (!entry) throw new AdminError('Waitlist entry no longer exists.', 404);
  const { rows: [trip] } = await client.query('SELECT b.capacity FROM public.trip_schedule t JOIN public.bus b USING(bus_id) WHERE t.trip_id=$1 FOR UPDATE OF t', [entry.trip_id]);
  if (!trip) throw new AdminError('Trip not found.', 404);
  await client.query('LOCK TABLE public.waitlist IN SHARE ROW EXCLUSIVE MODE');
  const { rows: [current] } = await client.query("SELECT *, to_char(travel_date,'YYYY-MM-DD') AS date_string FROM public.waitlist WHERE waitlist_id=$1 AND activated_booking_id IS NULL FOR UPDATE", [id]);
  if (!current) throw new AdminError('Waitlist entry no longer exists.', 404);
  if (body.action === 'remove') { await client.query('DELETE FROM public.waitlist WHERE waitlist_id=$1', [id]); return {recordId:id,result:{ok:true}}; }
  if (!current.date_string) throw new AdminError('Legacy waitlist entry has no date. Remove it and ask the passenger to join again.', 409);
  if (!(await validateTripDate(client, entry.trip_id, current.date_string))) throw new AdminError('This trip is no longer open for booking.', 409);
  const {rows:[first]} = await client.query('SELECT waitlist_id FROM public.waitlist WHERE trip_id=$1 AND travel_date=$2 AND activated_booking_id IS NULL ORDER BY queue_no,waitlist_id LIMIT 1', [entry.trip_id,current.date_string]);
  if (Number(first?.waitlist_id) !== id) throw new AdminError('Promote the first passenger for this date.',409);
  const {rows:[count]} = await client.query('SELECT COUNT(*)::int AS booked FROM transit.active_bookings WHERE trip_id=$1 AND travel_date=$2', [entry.trip_id,current.date_string]);
  if (Number(count.booked) >= Number(trip.capacity)) throw new AdminError('No seats available for this date.',409);
  await client.query('LOCK TABLE transit.bookings IN SHARE ROW EXCLUSIVE MODE');
  const {rows:[booking]} = await client.query(`INSERT INTO transit.bookings(booking_id,user_id,trip_id,travel_date)
    SELECT COALESCE(MAX(booking_id),0)+1,$1,$2,$3 FROM transit.bookings RETURNING booking_id`, [entry.user_id,entry.trip_id,current.date_string]);
  await client.query('UPDATE public.waitlist SET activated_booking_id=$1 WHERE waitlist_id=$2',[booking.booking_id,id]);
  return {recordId:id,result:{ok:true,booking_id:booking.booking_id}};
}

export async function mutateSection(pool: Pool, actorId: number, resource: AdminResource, body: Record<string, unknown>) {
  if (Object.keys(body).some(key => !['action', 'id', 'fields', 'expected'].includes(key))) throw new AdminError('Unexpected request field.');
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const membership = await client.query('SELECT user_id FROM transit.admin_users WHERE user_id = $1 FOR SHARE', [actorId]);
    if (!membership.rows.length) throw new AdminError('Admin access required.', 403);
    let mutation;
    if (resource === 'requests') mutation = await decideRequest(client, body);
    else if (resource === 'waitlist') mutation = await editWaitlist(client, body);
    else if (Object.hasOwn(tables, resource)) mutation = await editService(client, resource as keyof typeof tables, body);
    else throw new AdminError('This section is read-only.', 405);
    await client.query('INSERT INTO transit.admin_audit (actor_id, resource, action, record_id) VALUES ($1, $2, $3, $4)',
      [actorId, resource, String(body.action), mutation.recordId]);
    await client.query('COMMIT');
    return mutation.result;
  } catch (error) { await client.query('ROLLBACK').catch(() => {}); throw error; }
  finally { client.release(); }
}
