import pool from '@/lib/db';
import { requireAdmin, adminFailure } from '@/lib/admin/auth';
import { AdminError } from '@/lib/admin/validation';
import { validateTripDate } from '@/lib/travel-date';
import { assertNoScheduleConflict } from '@/lib/admin/scheduling';

export async function POST(request: Request) {
  let client;

  try {
    const admin = await requireAdmin();

    const body = await request.json();

    const {
      trip_id,
      bus_id,
      d_id,
      dept_time,
      travel_date,
    } = body;

    const validIds = [trip_id, bus_id, d_id].every(
      (value) => Number.isSafeInteger(value) && value > 0
    );

    const validTime =
      typeof dept_time === 'string' &&
      /^([01]\d|2[0-3]):[0-5]\d$/.test(dept_time);

    if (!validIds || !validTime) {
      throw new AdminError(
        'Enter a valid trip, bus, driver and departure time.'
      );
    }

    client = await pool.connect();

    await client.query('BEGIN');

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

    // Lock the original trip so its waitlist cannot change
    // while passengers are being assigned.
    const {
      rows: [originalTrip],
    } = await client.query(
      `SELECT
         trip_id,
         route_id,
         day_of_week
       FROM public.trip_schedule
       WHERE trip_id = $1
       FOR UPDATE`,
      [trip_id]
    );

    if (!originalTrip || !(await validateTripDate(client, trip_id, travel_date))) {
      throw new AdminError('Trip is unavailable on that date.', 400);
    }

    const {
      rows: [bus],
    } = await client.query(
      `SELECT
         bus_id,
         capacity
       FROM public.bus
       WHERE bus_id = $1
       FOR UPDATE`,
      [bus_id]
    );

    if (!bus) {
      throw new AdminError('Bus not found.', 404);
    }

    const driver = await client.query(
      `SELECT d_id
       FROM public.driver
       WHERE d_id = $1`,
      [d_id]
    );

    if (!driver.rowCount) {
      throw new AdminError('Driver not found.', 404);
    }

    await client.query(
      `LOCK TABLE
         public.trip_schedule,
         public.waitlist,
         transit.bookings
       IN SHARE ROW EXCLUSIVE MODE`
    );

    // The extra bus and driver must be free at this time on this date.
    await assertNoScheduleConflict(client, {
      busId: bus_id,
      driverId: d_id,
      deptTime: dept_time,
      serviceDate: travel_date,
      dayOfWeek: originalTrip.day_of_week,
    });

    // Take passengers from the queue in order,
    // up to the capacity of the additional bus.
    const { rows: entries } = await client.query(
      `SELECT
         waitlist_id,
         user_id
       FROM public.waitlist
       WHERE trip_id = $1
         AND travel_date = $3::date
         AND activated_booking_id IS NULL
       ORDER BY queue_no, waitlist_id
       LIMIT $2
       FOR UPDATE`,
      [trip_id, bus.capacity, travel_date]
    );

    const remainingSeats = Number(bus.capacity) - entries.length;

    // Create the additional trip using the original route and day.
    const {
      rows: [newTrip],
    } = await client.query(
      `INSERT INTO public.trip_schedule (
         trip_id,
         route_id,
         day_of_week,
         dept_time,
         bus_id,
         d_id,
         available_seats,
         service_date
       )
       SELECT
         COALESCE(MAX(trip_id), 0) + 1,
         $1,
         $2,
         $3,
         $4,
         $5,
         $6,
         $7::date
       FROM public.trip_schedule
       RETURNING trip_id`,
      [
        originalTrip.route_id,
        originalTrip.day_of_week,
        dept_time,
        bus_id,
        d_id,
        remainingSeats,
        travel_date,
      ]
    );

    // Create one unpaid booking for each assigned passenger.
    for (const entry of entries) {
      const {
        rows: [booking],
      } = await client.query(
        `INSERT INTO transit.bookings (
           booking_id,
           user_id,
           trip_id,
           travel_date
         )
         SELECT
           COALESCE(MAX(booking_id), 0) + 1,
           $1,
           $2,
           $3::date
         FROM transit.bookings
         RETURNING booking_id`,
        [
          entry.user_id,
          newTrip.trip_id,
          travel_date,
        ]
      );

      await client.query(
        `UPDATE public.waitlist
         SET activated_booking_id = $1
         WHERE waitlist_id = $2`,
        [
          booking.booking_id,
          entry.waitlist_id,
        ]
      );
    }

    // Move everyone still waiting to the additional trip.
    const movedWaitlist = await client.query(
      `UPDATE public.waitlist
       SET trip_id = $1
       WHERE trip_id = $2
         AND travel_date = $3::date
         AND activated_booking_id IS NULL`,
      [
        newTrip.trip_id,
        trip_id,
        travel_date,
      ]
    );

    await client.query(
      `INSERT INTO transit.admin_audit (
         actor_id,
         resource,
         action,
         record_id
       )
       VALUES ($1, $2, $3, $4)`,
      [
        admin.user_id,
        'waitlist',
        'activate',
        newTrip.trip_id,
      ]
    );

    await client.query('COMMIT');

    return Response.json({
      trip_id: newTrip.trip_id,
      assigned: entries.length,
      available: remainingSeats,
      still_waiting: movedWaitlist.rowCount,
    });
  } catch (error) {
    if (client) {
      await client.query('ROLLBACK').catch(() => {});
    }

    return adminFailure(error);
  } finally {
    client?.release();
  }
}