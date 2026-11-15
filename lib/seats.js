// The single rule for who may take a seat on a trip and date.
//
//   free    = capacity - confirmed bookings
//   waiting = passengers on the waitlist for that trip and date
//
// Seats are held for the waitlist: a passenger who is on the waitlist may take ANY free seat
// (first to pay wins), everyone else may only take seats beyond the number of people waiting.
// So a seat released by a cancellation is not visible to outsiders while anyone is waiting.
//
// Call inside a transaction that holds the trip row lock (SELECT ... FROM trip_schedule FOR UPDATE).
export async function seatState(client, tripId, travelDate, userId) {
  const { rows: [trip] } = await client.query(
    `SELECT b.capacity, r.fare FROM public.trip_schedule t
       JOIN public.bus b USING (bus_id) JOIN public.route r USING (route_id)
      WHERE t.trip_id = $1`, [tripId]);
  if (!trip) return null;

  const { rows: [booked] } = await client.query(
    'SELECT COUNT(*)::int AS n FROM transit.active_bookings WHERE trip_id = $1 AND travel_date = $2', [tripId, travelDate]);
  const { rows: [wait] } = await client.query(
    `SELECT COUNT(*)::int AS waiting, MIN(waitlist_id) FILTER (WHERE user_id = $3) AS my_entry
       FROM public.waitlist WHERE trip_id = $1 AND travel_date = $2 AND activated_booking_id IS NULL`,
    [tripId, travelDate, userId]);

  const free = Number(trip.capacity) - booked.n;
  const onWaitlist = wait.my_entry !== null && wait.my_entry !== undefined;
  return {
    capacity: Number(trip.capacity),
    fare: trip.fare,
    booked: booked.n,
    free,
    waiting: wait.waiting,
    onWaitlist,
    waitlistId: onWaitlist ? Number(wait.my_entry) : null,
    // May this passenger pay for a seat right now?
    canBook: onWaitlist ? free > 0 : free - wait.waiting > 0,
  };
}
