import { NextResponse } from 'next/server';
import pool from '../../../lib/db';

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const from = searchParams.get('from');
    const to = searchParams.get('to');

    let query = `SELECT * FROM schedules`;
    const params = [];

    if (from && to) {
      query += ` WHERE LOWER(route_from) LIKE LOWER($1) AND LOWER(route_to) LIKE LOWER($2)`;
      params.push(`%${from}%`, `%${to}%`);
    }

    query += ` ORDER BY departure_time ASC`;
    const result = await pool.query(query, params);

    return NextResponse.json(result.rows, { status: 200 });
  } catch (error) {
  console.error('Failed to fetch schedules:', error);
  return NextResponse.json({ 
    error: error.message,
    code: error.code,
    detail: error.detail 
  }, { status: 500 });
  }
}