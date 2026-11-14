import pool from '@/lib/db';
import type { DatabaseClient } from '@/lib/db';

import {
  requireAdmin,
  adminFailure,
} from '@/lib/admin/auth';

import { AdminError } from '@/lib/admin/validation';
import {
  assertNoScheduleConflict,
  insertDatedTrip,
} from '@/lib/admin/scheduling';

export async function GET() {
  try {
    await requireAdmin();

    const { rows: requests } = await pool.query(
      `SELECT
         q.id,
         q.origin,
         q.destination,

         TO_CHAR(
           q.departure_local,
           'YYYY-MM-DD HH24:MI'
         ) AS departure_local,

         q.status,
         q.trip_id,

         u.user_name,

         COALESCE(
           SUM(r.seats),
           0
         )::int AS reserved_seats

       FROM transit.shared_trip_requests q

       JOIN public."User" u
         ON u.user_id = q.created_by

       LEFT JOIN transit.shared_request_reservations r
         ON r.request_id = q.id

       GROUP BY
         q.id,
         u.user_name

       ORDER BY
         q.departure_local DESC`
    );

    // Choices for the approval form.
    const [buses, drivers, routes] = await Promise.all([
      pool.query('SELECT bus_id, bus_no, capacity FROM public.bus ORDER BY bus_no'),
      pool.query('SELECT d_id, d_name FROM public.driver ORDER BY d_name'),
      pool.query('SELECT route_id, origin, destination, fare FROM public.route ORDER BY origin, destination'),
    ]);

    return Response.json(
      {
        requests,
        buses: buses.rows,
        drivers: drivers.rows,
        routes: routes.rows,
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (error) {
    return adminFailure(error);
  }
}

function positiveInt(value: unknown): number | null {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0
    ? value
    : null;
}

export async function POST(request: Request) {
  let client: DatabaseClient | undefined;

  try {
    const admin = await requireAdmin();

    const body = await request.json().catch(() => null);

    const requestId = positiveInt(body?.request_id);
    const action = body?.action;

    if (!requestId || !['approve', 'reject'].includes(action)) {
      throw new AdminError('Choose a valid request and action.');
    }

    // Approval turns the request into a real trip, so it needs a bus and a driver.
    const busId = positiveInt(body?.bus_id);
    const driverId = positiveInt(body?.d_id);
    const chosenRouteId =
      body?.route_id === undefined || body?.route_id === null
        ? null
        : positiveInt(body.route_id);

    if (action === 'approve') {
      if (!busId || !driverId) {
        throw new AdminError('Choose a bus and a driver to approve this request.');
      }
      if (body?.route_id !== undefined && body?.route_id !== null && !chosenRouteId) {
        throw new AdminError('Choose a valid route.');
      }
    }

    client = await pool.connect();

    await client.query('BEGIN');

    // Confirm that the user still has admin access.
    const membership = await client.query(
      `SELECT user_id
       FROM transit.admin_users
       WHERE user_id = $1
       FOR SHARE`,
      [admin.user_id]
    );

    if (!membership.rowCount) {
      throw new AdminError('Admin access required.', 403);
    }

    const {
      rows: [req],
    } = await client.query(
      `SELECT
         q.id,
         q.origin,
         q.destination,
         q.status,
         TO_CHAR(q.departure_local, 'YYYY-MM-DD') AS travel_date,
         TO_CHAR(q.departure_local, 'HH24:MI') AS dept_time,
         q.departure_local > (NOW() AT TIME ZONE 'Asia/Kolkata') AS in_future,
         COALESCE((SELECT SUM(x.seats) FROM transit.shared_request_reservations x
                    WHERE x.request_id = q.id), 0)::int AS reserved_seats
       FROM transit.shared_trip_requests q
       WHERE q.id = $1
       FOR UPDATE OF q`,
      [requestId]
    );

    if (!req) {
      throw new AdminError('Request not found.', 404);
    }

    if (req.status !== 'Pending') {
      throw new AdminError(
        'The request was not found or has already been reviewed.',
        409
      );
    }

    let message = 'Trip request rejected.';
    let tripId: number | null = null;

    if (action === 'approve') {
      if (!req.in_future) {
        throw new AdminError(
          'This request is for a time that has already passed. Reject it instead.',
          409
        );
      }

      // 1. Which route? The request holds free text, trips need a route_id.
      const { rows: matches } = await client.query(
        `SELECT route_id
         FROM public.route
         WHERE LOWER(origin) = LOWER($1) AND LOWER(destination) = LOWER($2)
         ORDER BY route_id`,
        [req.origin, req.destination]
      );

      const routeId = chosenRouteId ?? (matches.length === 1 ? Number(matches[0].route_id) : null);

      if (!routeId) {
        throw new AdminError(
          matches.length
            ? 'Several routes match this request. Choose one.'
            : `No route exists for ${req.origin} → ${req.destination}. Create the route first (Routes section), or choose an existing route.`,
          409
        );
      }

      const route = await client.query(
        'SELECT route_id FROM public.route WHERE route_id = $1',
        [routeId]
      );
      if (!route.rowCount) throw new AdminError('Route not found.', 404);

      // 2. Bus and driver must exist.
      const { rows: [bus] } = await client.query(
        'SELECT bus_id, capacity FROM public.bus WHERE bus_id = $1 FOR UPDATE',
        [busId]
      );
      if (!bus) throw new AdminError('Bus not found.', 404);

      const driver = await client.query(
        'SELECT d_id FROM public.driver WHERE d_id = $1',
        [driverId]
      );
      if (!driver.rowCount) throw new AdminError('Driver not found.', 404);

      // 3. Reject double-booked buses/drivers, then create the dated trip.
      await client.query('LOCK TABLE public.trip_schedule IN SHARE ROW EXCLUSIVE MODE');

      await assertNoScheduleConflict(client, {
        busId: busId as number,
        driverId: driverId as number,
        deptTime: req.dept_time,
        serviceDate: req.travel_date,
        dayOfWeek: '',
      });

      tripId = await insertDatedTrip(client, {
        routeId,
        busId: busId as number,
        driverId: driverId as number,
        deptTime: req.dept_time,
        serviceDate: req.travel_date,
        seats: Number(bus.capacity),
      });

      await client.query(
        `INSERT INTO transit.admin_audit (actor_id, resource, action, record_id)
         VALUES ($1, 'trips', 'create', $2)`,
        [admin.user_id, tripId]
      );

      message =
        `Approved. Trip #${tripId} is scheduled for ${req.travel_date} at ${req.dept_time} ` +
        `and is open for booking. ${req.reserved_seats} seat(s) were requested; the bus has ${bus.capacity}.`;
    }

    const {
      rows: [updated],
    } = await client.query(
      `UPDATE transit.shared_trip_requests
       SET status = $1, trip_id = $3
       WHERE id = $2 AND status = 'Pending'
       RETURNING id, status, trip_id`,
      [action === 'approve' ? 'Approved' : 'Rejected', requestId, tripId]
    );

    await client.query(
      `INSERT INTO transit.admin_audit (actor_id, resource, action, record_id)
       VALUES ($1, $2, $3, $4)`,
      [admin.user_id, 'shared_requests', action, requestId]
    );

    await client.query('COMMIT');

    return Response.json(
      { message, request: updated, trip_id: tripId },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (error) {
    if (client) {
      await client.query('ROLLBACK').catch(() => {});
    }

    if (error && typeof error === 'object' && 'code' in error && error.code === '42703') {
      return adminFailure(
        new AdminError('Run database/trip-request-conversion.sql first.', 503)
      );
    }

    return adminFailure(error);
  } finally {
    client?.release();
  }
}
