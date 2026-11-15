import { getUserId, unauthorized } from '../../../lib/session';
import pool from '../../../lib/db';

export async function GET(request) {
  const userId = await getUserId();

  if (!userId) {
    return unauthorized();
  }

  const params = new URL(request.url).searchParams;

  try {
    // Temporary diagnostic: identifies the database used by the app.
    const diagnostic = await pool.query(`
      SELECT
        current_database() AS database_name,
        inet_server_addr() AS server_address,
        inet_server_port() AS server_port,
        to_regclass('transit.active_bookings') AS active_bookings,
        to_regclass('transit.seat_announcements') AS seat_announcements
    `);

    console.log('SCHEDULE DATABASE:', diagnostic.rows[0]);

    const { rows } = await pool.query(
      `
      WITH dates AS (
        SELECT
          ((now() AT TIME ZONE 'Asia/Kolkata')::date + n)::date AS travel_date
        FROM generate_series(0, 6) AS n
      )
      SELECT
        t.trip_id AS id,
        to_char(d.travel_date, 'YYYY-MM-DD') AS travel_date,
        t.day_of_week,
        t.dept_time AS departure_time,

        (
          EXISTS (
            SELECT 1
            FROM transit.active_bookings old
            WHERE old.trip_id = t.trip_id
              AND old.travel_date IS NULL
          )
          OR EXISTS (
            SELECT 1
            FROM public.waitlist old
            WHERE old.trip_id = t.trip_id
              AND old.travel_date IS NULL
              AND old.activated_booking_id IS NULL
          )
        ) AS legacy_unresolved,

        GREATEST(
          0,
          b.capacity
          - (
              SELECT COUNT(*)
              FROM transit.active_bookings bk
              WHERE bk.trip_id = t.trip_id
                AND bk.travel_date = d.travel_date
            )
          - (
              SELECT COUNT(*)
              FROM public.waitlist waiting
              WHERE waiting.trip_id = t.trip_id
                AND waiting.travel_date = d.travel_date
                AND waiting.activated_booking_id IS NULL
            )
        )::int AS available_seats,

        (
          SELECT COUNT(*)::int
          FROM public.waitlist w
          WHERE w.trip_id = t.trip_id
            AND w.travel_date = d.travel_date
            AND w.activated_booking_id IS NULL
        ) AS waiting_count,

        b.bus_no AS bus_number,
        r.origin AS route_from,
        r.destination AS route_to,
        r.fare,
        dr.d_name AS driver_name,

        ARRAY(
          SELECT s.stop_name
          FROM public.stop_order o
          JOIN public.stops s USING (stop_id)
          WHERE o.route_id = r.route_id
          ORDER BY o.sequence_no
        ) AS stops

      FROM dates d

      JOIN public.trip_schedule t
        ON (
          t.service_date = d.travel_date
          OR (
            t.service_date IS NULL
            AND EXTRACT(DOW FROM d.travel_date) =
              CASE t.day_of_week
                WHEN 'Sunday' THEN 0
                WHEN 'Monday' THEN 1
                WHEN 'Tuesday' THEN 2
                WHEN 'Wednesday' THEN 3
                WHEN 'Thursday' THEN 4
                WHEN 'Friday' THEN 5
                WHEN 'Saturday' THEN 6
              END
          )
        )

      JOIN public.bus b USING (bus_id)
      JOIN public.route r USING (route_id)
      JOIN public.driver dr ON dr.d_id = t.d_id

      WHERE r.origin ILIKE $1
        AND r.destination ILIKE $2

      ORDER BY
        d.travel_date,
        t.dept_time,
        t.trip_id
      `,
      [
        '%' + (params.get('from') || '').trim() + '%',
        '%' + (params.get('to') || '').trim() + '%',
      ]
    );

    return Response.json(rows);
  } catch (error) {
    console.error('Timetable lookup error:', error);

    return Response.json(
      {
        error: 'Could not load trips. Check the database migration and connection.',
      },
      { status: 500 }
    );
  }
}