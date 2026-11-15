// Validate on the server, using the same time zone as the timetable.
export async function validateTripDate(client, tripId, value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(value + 'T00:00:00Z');
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) return false;
  const { rows } = await client.query(`SELECT 1 FROM public.trip_schedule t
    WHERE t.trip_id=$1
    AND $2::date+t.dept_time > clock_timestamp() AT TIME ZONE 'Asia/Kolkata'
    AND NOT EXISTS (SELECT 1 FROM transit.active_bookings old WHERE old.trip_id=t.trip_id AND old.travel_date IS NULL)
    AND NOT EXISTS (SELECT 1 FROM public.waitlist old WHERE old.trip_id=t.trip_id AND old.travel_date IS NULL AND old.activated_booking_id IS NULL)
    AND $2::date BETWEEN (now() AT TIME ZONE 'Asia/Kolkata')::date
      AND (now() AT TIME ZONE 'Asia/Kolkata')::date + 6
    AND (t.service_date=$2::date OR (t.service_date IS NULL AND
      EXTRACT(DOW FROM $2::date)=CASE t.day_of_week WHEN 'Sunday' THEN 0 WHEN 'Monday' THEN 1
      WHEN 'Tuesday' THEN 2 WHEN 'Wednesday' THEN 3 WHEN 'Thursday' THEN 4
      WHEN 'Friday' THEN 5 WHEN 'Saturday' THEN 6 END))`, [tripId, value]);
  return rows.length > 0;
}
