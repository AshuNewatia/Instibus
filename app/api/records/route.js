import { getUserId, unauthorized } from '../../../lib/session';
import pool from '../../../lib/db';
import { projectTables } from '../../../lib/tables';

export async function GET(request) {
  if (!(await getUserId())) return unauthorized();
  const params = new URL(request.url).searchParams;
  const table = projectTables.find(([label]) => label === params.get('table'));
  const page = Number(params.get('page') || 1);
  if (!table || !Number.isSafeInteger(page) || page < 1 || page > 1000000)
    return Response.json({ error: 'Invalid table or page.' }, { status: 400 });
  try {
    // SQL identifiers come exclusively from the fixed list above.
    const result = await pool.query(
      `SELECT * FROM ${table[1]} ORDER BY ${table[2]} LIMIT 26 OFFSET $1`, [(page - 1) * 25]);
    return Response.json({ columns: result.fields.map(field => field.name), rows: result.rows.slice(0, 25), hasMore: result.rows.length > 25 });
  } catch (error) {
    console.error('Project data lookup', table[1], error);
    return Response.json({ error: 'Could not read ' + table[1] + '. Check your schema and database connection.' }, { status: 500 });
  }
}
