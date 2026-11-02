import pool from '../../../lib/db';
import { demoUserId } from '../../../lib/demo';

export async function GET() {
  try {
    const { rows } = await pool.query(
      'SELECT user_id, user_name, roll_no FROM public."User" WHERE user_id = $1', [demoUserId]
    );
    if (!rows.length) return Response.json({ error: 'Demo passenger missing. Seed the users table or set INSTIBUS_DEMO_USER_ID.' }, { status: 404 });
    return Response.json(rows[0]);
  } catch (error) {
    console.error('Passenger lookup', error);
    return Response.json({ error: 'Could not load the demo passenger.' }, { status: 500 });
  }
}
