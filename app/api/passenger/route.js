import pool from '../../../lib/db';
import { getUserId, unauthorized } from '../../../lib/session';
import { findAdmin } from '../../../lib/admin/auth';

export async function GET() {
  const userId = await getUserId();

  if (!userId) {
    return unauthorized();
  }

  try {
    const { rows } = await pool.query(
      `SELECT user_id, user_name, roll_no, email, year
       FROM public."User"
       WHERE user_id = $1`,
      [userId]
    );

    if (!rows.length) {
      return Response.json(
        {
          error:
            'Your account was not found. Sign out and sign in again.',
        },
        { status: 404 }
      );
    }

    return Response.json({ ...rows[0], is_admin: Boolean(await findAdmin(userId)) }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    console.error('Passenger lookup', error);

    return Response.json(
      { error: 'Could not load your account.' },
      { status: 500 }
    );
  }
}
