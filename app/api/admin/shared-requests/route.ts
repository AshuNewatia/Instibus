import pool from '@/lib/db';

import {
  requireAdmin,
  adminFailure,
} from '@/lib/admin/auth';

import { AdminError } from '@/lib/admin/validation';

export async function GET() {
  try {
    await requireAdmin();

    const { rows } = await pool.query(
      `SELECT
         q.id,
         q.origin,
         q.destination,

         TO_CHAR(
           q.departure_local,
           'YYYY-MM-DD HH24:MI'
         ) AS departure_local,

         q.status,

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

    return Response.json(rows, {
      headers: {
        'Cache-Control': 'no-store',
      },
    });
  } catch (error) {
    return adminFailure(error);
  }
}

export async function POST(request: Request) {
  let client;

  try {
    const admin = await requireAdmin();

    const body = await request.json().catch(() => null);

    const requestId = Number(body?.request_id);
    const action = body?.action;

    if (
      !Number.isSafeInteger(requestId) ||
      requestId < 1 ||
      !['approve', 'reject'].includes(action)
    ) {
      throw new AdminError(
        'Choose a valid request and action.'
      );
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
      throw new AdminError(
        'Admin access required.',
        403
      );
    }

    const newStatus =
      action === 'approve'
        ? 'Approved'
        : 'Rejected';

    const { rows: [updated] } = await client.query(
      `UPDATE transit.shared_trip_requests

       SET status = $1

       WHERE id = $2
         AND status = 'Pending'

       RETURNING
         id,
         status`,
      [
        newStatus,
        requestId,
      ]
    );

    if (!updated) {
      throw new AdminError(
        'The request was not found or has already been reviewed.',
        409
      );
    }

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
        'shared_requests',
        action,
        requestId,
      ]
    );

    await client.query('COMMIT');

    return Response.json(
      {
        message:
          action === 'approve'
            ? 'Trip request approved.'
            : 'Trip request rejected.',

        request: updated,
      },
      {
        headers: {
          'Cache-Control': 'no-store',
        },
      }
    );
  } catch (error) {
    if (client) {
      await client.query('ROLLBACK').catch(() => {});
    }

    return adminFailure(error);
  } finally {
    client?.release();
  }
}