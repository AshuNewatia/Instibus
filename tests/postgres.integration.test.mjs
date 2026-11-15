import test from 'node:test';
import assert from 'node:assert/strict';
import pg from 'pg';

import { seatState } from '../lib/seats.js';

const url = process.env.INSTIBUS_TEST_DATABASE_URL;

if (!url) {
  throw new Error(
    'Set INSTIBUS_TEST_DATABASE_URL to a dedicated test database; never use your normal database.'
  );
}

const database = decodeURIComponent(
  new URL(url).pathname.slice(1)
);

if (!/(^|[_-])test($|[_-])/i.test(database)) {
  throw new Error(
    'Safety check: test database name must contain test as a separate word, for example instibus_test.'
  );
}

const pool = new pg.Pool({
  connectionString: url,
  max: 1,
});

test(
  'PostgreSQL: availability is date-specific and protects waitlisted seats',
  async () => {
    const client = await pool.connect();

    // A high random ID reduces the chance of a collision.
    // All inserted rows are rolled back after the test.
    const id =
      1500000000 +
      Math.floor(Math.random() * 100000000);

    const suffix = String(id);

    try {
      await client.query('BEGIN');

      await client.query(
        `INSERT INTO public."User"
          (user_id, roll_no, user_name, year, email)
         VALUES ($1, $2, $3, 1, $4)`,
        [
          id,
          `T${suffix}`,
          'Test passenger',
          `test${suffix}@example.invalid`,
        ]
      );

      await client.query(
        `INSERT INTO public.driver
          (d_id, d_name, license_no, phone_no)
         VALUES ($1, $2, $3, $4)`,
        [
          id,
          'Test driver',
          `T${suffix}`,
          suffix,
        ]
      );

      await client.query(
        `INSERT INTO public.bus
          (bus_id, bus_no, capacity)
         VALUES ($1, $2, 2)`,
        [
          id,
          `T${suffix}`,
        ]
      );

      await client.query(
        `INSERT INTO public.route
          (route_id, origin, destination, fare)
         VALUES ($1, $2, $3, 75)`,
        [
          id,
          'Test A',
          'Test B',
        ]
      );

      await client.query(
        `INSERT INTO public.trip_schedule
          (
            trip_id,
            d_id,
            bus_id,
            route_id,
            dept_time,
            day_of_week,
            available_seats
          )
         VALUES ($1, $1, $1, $1, '08:00', 'Monday', 2)`,
        [id]
      );

      await client.query(
        `SELECT trip_id
         FROM public.trip_schedule
         WHERE trip_id = $1
         FOR UPDATE`,
        [id]
      );

      const firstDate = '2026-11-16';
      const secondDate = '2026-11-23';

      const initial = await seatState(
        client,
        id,
        firstDate,
        id
      );

      assert.equal(initial.free, 2);
      assert.equal(initial.canBook, true);

      await client.query(
        `INSERT INTO transit.bookings
          (booking_id, user_id, trip_id, travel_date)
         VALUES ($1, $1, $1, $2)`,
        [id, firstDate]
      );

      const first = await seatState(
        client,
        id,
        firstDate,
        id
      );

      const second = await seatState(
        client,
        id,
        secondDate,
        id
      );

      assert.equal(
        first.free,
        1,
        'One booking should consume one seat on its own date'
      );

      assert.equal(
        second.free,
        2,
        'A booking on another date must not consume this date’s seats'
      );

      await client.query(
        `INSERT INTO public.waitlist
          (
            waitlist_id,
            queue_no,
            user_id,
            trip_id,
            travel_date
          )
         VALUES ($1, 1, $1, $1, $2)`,
        [id, firstDate]
      );

      const outsider = await seatState(
        client,
        id,
        firstDate,
        id + 1
      );

      const waiting = await seatState(
        client,
        id,
        firstDate,
        id
      );

      assert.equal(
        outsider.canBook,
        false,
        'A waiting passenger takes priority over a new passenger'
      );

      assert.equal(
        waiting.canBook,
        true,
        'A waitlisted passenger can take an open seat'
      );
    } finally {
      await client.query('ROLLBACK').catch(() => {});

      client.release();

      await pool.end();
    }
  }
);