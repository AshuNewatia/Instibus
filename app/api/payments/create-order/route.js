import pool from '../../../../lib/db';
import { getUserId, unauthorized } from '../../../../lib/session';
import { validateTripDate } from '../../../../lib/travel-date';
import { createOrder, razorpayKeyId } from '../../../../lib/razorpay';
import { seatState } from '../../../../lib/seats';

// Step 2 of the flow: creates a Razorpay order ONLY. No booking row is written here,
// so closing checkout or a failed payment leaves nothing behind.
export async function POST(request) {
  const userId = await getUserId();
  if (!userId) return unauthorized();
  const { schedule_id, travel_date } = await request.json().catch(() => ({})) || {};
  if (!Number.isSafeInteger(schedule_id) || schedule_id < 1)
    return Response.json({ error: 'Choose a trip.' }, { status: 400 });

  const client = await pool.connect();
  try {
    if (!(await validateTripDate(client, schedule_id, travel_date)))
      return Response.json({ error: 'This trip is unavailable on the selected date.' }, { status: 400 });

    const seats = await seatState(client, schedule_id, travel_date, userId);
    if (!seats) return Response.json({ error: 'Trip not found.' }, { status: 404 });

    const { rows: mine } = await client.query(
      'SELECT 1 FROM transit.active_bookings WHERE trip_id=$1 AND travel_date=$2 AND user_id=$3 LIMIT 1',
      [schedule_id, travel_date, userId]);
    if (mine.length) return Response.json({ error: 'You already have a reservation for this trip and date.' }, { status: 409 });

<<<<<<< Updated upstream
    // Seats released by cancellations are held for the waitlist (see lib/seats.js).
    if (!seats.canBook)
      return Response.json({
        error: seats.onWaitlist ? 'That seat was just taken. You are still on the waitlist.'
                                : 'This bus is full. You can join the waitlist instead.',
        full: true }, { status: 409 });
=======
    const { rows: [count] } = await client.query(
      'SELECT COUNT(*)::int AS booked FROM transit.active_bookings WHERE trip_id=$1 AND travel_date=$2', [schedule_id, travel_date]);
    if (count.booked >= Number(trip.capacity))
      return Response.json({ error: 'This bus is full. You can join the waitlist instead.', full: true }, { status: 409 });
>>>>>>> Stashed changes

    const trip = { fare: seats.fare };
    const amountPaise = Math.round(Number(trip.fare) * 100);
    if (!(amountPaise > 0)) return Response.json({ error: 'Fare is not configured for this route.' }, { status: 500 });

    // Notes are stored by Razorpay and read back server-side at verify time,
    // so the client can never change who/what/how much is being paid for.
    const order = await createOrder({
      amountPaise,
      receipt: `u${userId}-t${schedule_id}-${travel_date}`.slice(0, 40),
      notes: { user_id: String(userId), schedule_id: String(schedule_id), travel_date },
    });
    return Response.json({ order_id: order.id, amount: order.amount, currency: order.currency, key_id: razorpayKeyId() });
  } catch (error) {
    console.error('Create order failed', error);
    return Response.json({ error: 'Could not start payment. Please try again.' }, { status: 500 });
  } finally { client.release(); }
}
