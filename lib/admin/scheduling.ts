import type { DatabaseClient } from '@/lib/db';
import { AdminError } from './validation';

// A bus or a driver cannot start two trips closer together than this. The schema stores no
// trip duration, so this is the rule of thumb for "the bus is still out on the previous run".
export const MIN_GAP_MINUTES = 60;

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const;

export function weekdayOf(date: string): string {
  return WEEKDAYS[new Date(date + 'T00:00:00Z').getUTCDay()];
}

export interface SlotInput {
  busId: number;
  driverId: number;
  deptTime: string;          // HH:MM or HH:MM:SS
  serviceDate: string | null; // YYYY-MM-DD for a one-off trip, null for a weekly (recurring) trip
  dayOfWeek: string;          // used for recurring trips; derived from serviceDate for one-offs
  excludeTripId?: number;     // the trip being edited
}

// Call this AFTER `LOCK TABLE public.trip_schedule IN SHARE ROW EXCLUSIVE MODE`, in the same
// transaction as the insert/update, so two admins cannot both pass the check for the same slot.
export async function assertNoScheduleConflict(client: DatabaseClient, slot: SlotInput): Promise<void> {
  const dated = slot.serviceDate !== null;
  const day = dated ? weekdayOf(slot.serviceDate as string) : slot.dayOfWeek;
  const { rows: [clash] } = await client.query(
    `SELECT t.trip_id, t.bus_id, t.d_id, to_char(t.dept_time,'HH24:MI') AS dept, b.bus_no, d.d_name,
            (t.bus_id = $1) AS same_bus
       FROM public.trip_schedule t
       JOIN public.bus b USING (bus_id)
       JOIN public.driver d USING (d_id)
      WHERE (t.bus_id = $1 OR t.d_id = $2)
        AND t.trip_id <> $4
        AND ABS(EXTRACT(EPOCH FROM (t.dept_time - $3::time))) < $5 * 60
        AND (
          CASE WHEN $6::date IS NOT NULL
            -- one-off trip: clashes with that exact date, and with weekly trips on that weekday
            THEN (t.service_date = $6::date OR (t.service_date IS NULL AND t.day_of_week = $7))
            -- weekly trip: clashes with other weekly trips that weekday, and with upcoming one-offs on it
            ELSE (t.day_of_week = $7 AND (t.service_date IS NULL
                  OR t.service_date >= (NOW() AT TIME ZONE 'Asia/Kolkata')::date))
          END)
      ORDER BY (t.bus_id = $1) DESC, t.trip_id
      LIMIT 1`,
    [slot.busId, slot.driverId, slot.deptTime, slot.excludeTripId ?? 0, MIN_GAP_MINUTES, slot.serviceDate, day]);
  if (!clash) return;
  const when = dated ? 'on ' + slot.serviceDate : 'every ' + day;
  const who = clash.same_bus ? `Bus ${clash.bus_no}` : `Driver ${clash.d_name}`;
  throw new AdminError(
    `Scheduling conflict: ${who} is already assigned to trip #${clash.trip_id} at ${clash.dept} ${when} ` +
    `(trips must be at least ${MIN_GAP_MINUTES} minutes apart). Choose another ${clash.same_bus ? 'bus' : 'driver'} or time.`, 409);
}

// Inserts a one-off (dated) trip. Same MAX+1 id scheme as the rest of the admin code.
// Caller must hold the trip_schedule lock and have run assertNoScheduleConflict.
export async function insertDatedTrip(client: DatabaseClient, trip: {
  routeId: number; busId: number; driverId: number; deptTime: string; serviceDate: string; seats: number;
}): Promise<number> {
  const { rows: [row] } = await client.query(
    `INSERT INTO public.trip_schedule (trip_id, route_id, day_of_week, dept_time, bus_id, d_id, available_seats, service_date)
     SELECT COALESCE(MAX(trip_id), 0) + 1, $1, $2, $3, $4, $5, $6, $7::date FROM public.trip_schedule
     RETURNING trip_id`,
    [trip.routeId, weekdayOf(trip.serviceDate), trip.deptTime, trip.busId, trip.driverId, trip.seats, trip.serviceDate]);
  return Number(row.trip_id);
}
