export const projectTables = [
  ['Passengers', 'public."User"', 'user_id'],
  ['Drivers', 'public.driver', 'd_id'],
  ['Buses', 'public.bus', 'bus_id'],
  ['Routes', 'public.route', 'route_id'],
  ['Stops', 'public.stops', 'stop_id'],
  ['Stop order', 'public.stop_order', 'route_id, sequence_no'],
  ['Trips', 'public.trip_schedule', 'trip_id'],
  ['Bookings', 'transit.bookings', 'booking_id'],
  ['Payments', 'transit.payments', 'payment_id'],
  ['Trip requests', 'public.request', 'request_id'],
  ['Waitlist', 'public.waitlist', 'trip_id, queue_no, waitlist_id']
];
