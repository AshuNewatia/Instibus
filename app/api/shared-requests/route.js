import pool from '@/lib/db';

import {
  getUserId,
  unauthorized,
} from '@/lib/session';

export async function GET() {
  const userId = await getUserId();

  if (!userId) {
    return unauthorized();
  }

  try {
    const { rows } = await pool.query(
      `SELECT
         q.id,
         q.origin,
         q.destination,

         TO_CHAR(
           q.departure_local,
           'YYYY-MM-DD"T"HH24:MI'
         ) AS departure_local,

         q.status,

         COALESCE(
           SUM(r.seats),
           0
         )::int AS reserved_seats,

         COALESCE(
           MAX(r.seats) FILTER (WHERE r.user_id = $1),
           0
         )::int AS my_seats

       FROM transit.shared_trip_requests q

       LEFT JOIN transit.shared_request_reservations r
         ON r.request_id = q.id

       WHERE q.departure_local >=
             (NOW() AT TIME ZONE 'Asia/Kolkata')
         AND q.status <> 'Rejected'

       GROUP BY q.id

       ORDER BY
         q.departure_local,
         q.id`,
      [userId]
    );

    return Response.json(rows, {
      headers: {
        'Cache-Control': 'no-store',
      },
    });
  } catch (error) {
    console.error('Shared requests:', error);

    return Response.json(
      {
        error:
          'Could not load trip requests. Run database/shared-trip-requests.sql.',
      },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  const userId = await getUserId();

  if (!userId) {
    return unauthorized();
  }

  const body = await request.json().catch(() => null);

  if (
    !body ||
    !['create', 'reserve'].includes(body.action) ||
    !Number.isInteger(body.seats) ||
    body.seats < 1 ||
    body.seats > 5
  ) {
    return Response.json(
      { error: 'Select between 1 and 5 seats.' },
      { status: 400 }
    );
  }

  let client;

  try {
    client = await pool.connect();

    await client.query('BEGIN');

    let requestId;

    if (body.action === 'create') {
      const origin =
        typeof body.origin === 'string'
          ? body.origin.trim().replace(/\s+/g, ' ')
          : '';

      const destination =
        typeof body.destination === 'string'
          ? body.destination.trim().replace(/\s+/g, ' ')
          : '';

      const validDate =
        typeof body.departure_local === 'string' &&
        /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(
          body.departure_local
        );

      if (
        !origin ||
        !destination ||
        origin.length > 100 ||
        destination.length > 100 ||
        origin.toLowerCase() === destination.toLowerCase() ||
        !validDate
      ) {
        await client.query('ROLLBACK');

        return Response.json(
          {
            error:
              'Enter different pickup and drop points and a valid date and time.',
          },
          { status: 400 }
        );
      }

      const dateCheck = await client.query(
        `SELECT
           $1::timestamp >
           NOW() AT TIME ZONE 'Asia/Kolkata'
           AS future`,
        [body.departure_local]
      );

      if (!dateCheck.rows[0].future) {
        await client.query('ROLLBACK');

        return Response.json(
          {
            error:
              'Choose a future date and time in India time.',
          },
          { status: 400 }
        );
      }

      // Prevent simultaneous requests from creating duplicates.
      await client.query(
        `LOCK TABLE transit.shared_trip_requests
         IN SHARE ROW EXCLUSIVE MODE`
      );

      const match = await client.query(
        `SELECT id

         FROM transit.shared_trip_requests

         WHERE LOWER(origin) = LOWER($1)
           AND LOWER(destination) = LOWER($2)

           AND departure_local::date =
               ($3::timestamp)::date

           AND departure_local BETWEEN
               $3::timestamp - INTERVAL '1 hour'
               AND
               $3::timestamp + INTERVAL '1 hour'

           AND status <> 'Rejected'

         ORDER BY
           ABS(
             EXTRACT(
               EPOCH FROM (
                 departure_local - $3::timestamp
               )
             )
           ),
           id

         LIMIT 1`,
        [
          origin,
          destination,
          body.departure_local,
        ]
      );

      if (match.rowCount) {
        await client.query('ROLLBACK');

        return Response.json(
          {
            error:
              'A similar request already exists within one hour. Reserve seats on that request instead.',

            existing_id: match.rows[0].id,
          },
          { status: 409 }
        );
      }

      const result = await client.query(
        `INSERT INTO transit.shared_trip_requests (
           origin,
           destination,
           departure_local,
           created_by
         )
         VALUES ($1, $2, $3, $4)
         RETURNING id`,
        [
          origin,
          destination,
          body.departure_local,
          userId,
        ]
      );

      requestId = result.rows[0].id;
    } else {
      requestId = Number(body.request_id);

      if (
        !Number.isSafeInteger(requestId) ||
        requestId < 1
      ) {
        await client.query('ROLLBACK');

        return Response.json(
          { error: 'Invalid request.' },
          { status: 400 }
        );
      }

      const result = await client.query(
        `SELECT id

         FROM transit.shared_trip_requests

         WHERE id = $1
           AND status = 'Pending'
           AND departure_local >
               NOW() AT TIME ZONE 'Asia/Kolkata'

         FOR UPDATE`,
        [requestId]
      );

      if (!result.rowCount) {
        await client.query('ROLLBACK');

        return Response.json(
          {
            error:
              'This request is no longer open for reservations.',
          },
          { status: 409 }
        );
      }
    }

    await client.query(
      `INSERT INTO transit.shared_request_reservations (
         request_id,
         user_id,
         seats
       )
       VALUES ($1, $2, $3)`,
      [
        requestId,
        userId,
        body.seats,
      ]
    );

    await client.query('COMMIT');

    return Response.json(
      { id: requestId },
      { status: 201 }
    );
  } catch (error) {
    if (client) {
      await client.query('ROLLBACK').catch(() => {});
    }

    console.error(
      'Shared request:',
      error.code || error.name
    );

    return Response.json(
      {
        error:
          error.code === '23505'
            ? 'You already reserved seats on this request.'
            : 'Could not save request. Check the date and database setup.',
      },
      {
        status: error.code === '23505' ? 409 : 500,
      }
    );
  } finally {
    client?.release();
  }
}