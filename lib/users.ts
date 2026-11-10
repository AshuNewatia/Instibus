import pool from './db';
import type { GoogleProfile } from './google';

// IIT Indore emails look like ce250004008@iiti.ac.in -> roll no CE250004008, admitted 2025.
function guessProfile(email: string) {
  const local = email.split('@')[0];
  const admitted = /^[a-z]+(\d{2})\d+$/i.exec(local);
  let year = 1;
  if (admitted) {
    const now = new Date();
    const academicStart = now.getMonth() >= 6 ? now.getFullYear() : now.getFullYear() - 1; // new year starts ~July
    year = Math.min(Math.max(academicStart - (2000 + Number(admitted[1])) + 1, 1), 6);
  }
  return { rollNo: local.toUpperCase().slice(0, 20), year };
}

// Returns the user_id for this email. Existing rows are matched by email; new people get a row.
export async function findOrCreateUser({ email, name }: GoogleProfile): Promise<number> {
  const found = await pool.query<{ user_id: number }>('SELECT user_id FROM public."User" WHERE lower(email) = $1', [email]);
  if (found.rowCount) return found.rows[0].user_id;

  const { rollNo, year } = guessProfile(email);
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    // user_id is not auto-increment, so serialise inserts the same way the request route does.
    await client.query('LOCK TABLE public."User" IN SHARE ROW EXCLUSIVE MODE');
    const again = await client.query<{ user_id: number }>('SELECT user_id FROM public."User" WHERE lower(email) = $1', [email]);
    if (again.rowCount) {
      await client.query('COMMIT');
      return again.rows[0].user_id;
    }
    const { rows: [row] } = await client.query<{ user_id: number }>(
      `INSERT INTO public."User" (user_id, roll_no, user_name, year, email)
       SELECT COALESCE(MAX(user_id), 0) + 1, $1, $2, $3, $4 FROM public."User"
       RETURNING user_id`,
      [rollNo, name.slice(0, 100), year, email.slice(0, 100)]);
    await client.query('COMMIT');
    return row.user_id;
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}
