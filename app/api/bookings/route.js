import { NextResponse } from 'next/server';
import pool from '../../../lib/db';

export async function POST(request) {
  const client = await pool.connect();
  try {
    const body = await request.json();
    const { schedule_id, passenger_name, passenger_email, passenger_id, seat_count } = body;

    if (!schedule_id || !passenger_name || !passenger_email || !passenger_id) {
      return NextResponse.json({ error: 'Missing required booking fields' }, { status: 400 });
    }

    const seats = parseInt(seat_count || 1, 10);

    // Run within a transaction with row-level locking to avoid race conditions
    await client.query('BEGIN');

    const scheduleRes = await client.query(
      `SELECT * FROM schedules WHERE id = $1 FOR UPDATE`,
      [schedule_id]
    );

    if (scheduleRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return NextResponse.json({ error: 'Schedule not found' }, { status: 404 });
    }

    const schedule = scheduleRes.rows[0];
    if (schedule.available_seats < seats) {
      await client.query('ROLLBACK');
      return NextResponse.json({ error: 'Not enough seats available' }, { status: 400 });
    }

    // Deduct available seats
    await client.query(
      `UPDATE schedules SET available_seats = available_seats - $1 WHERE id = $2`,
      [seats, schedule_id]
    );

    const bookingCode = `IB-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
    const totalFare = Number(schedule.fare) * seats;

    // Create booking record
    const bookingRes = await client.query(
      `INSERT INTO bookings (schedule_id, passenger_name, passenger_email, passenger_id, seat_count, total_fare, booking_code)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [schedule_id, passenger_name, passenger_email, passenger_id, seats, totalFare, bookingCode]
    );

    await client.query('COMMIT');

    return NextResponse.json({
      booking: bookingRes.rows[0],
      schedule,
    }, { status: 201 });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Booking error:', error);
    return NextResponse.json({ error: 'Failed to complete booking' }, { status: 500 });
  } finally {
    client.release();
  }
}