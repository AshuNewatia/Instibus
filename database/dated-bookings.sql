-- Back up the database first. Run after waitlist-activation.sql.
BEGIN;
ALTER TABLE transit.bookings ADD COLUMN IF NOT EXISTS travel_date date;
ALTER TABLE public.waitlist ADD COLUMN IF NOT EXISTS travel_date date;
ALTER TABLE public.trip_schedule ADD COLUMN IF NOT EXISTS service_date date;
DROP INDEX IF EXISTS public.waitlist_one_active_entry_per_user_trip;
CREATE UNIQUE INDEX IF NOT EXISTS waitlist_active_user_trip_date ON public.waitlist (user_id, trip_id, travel_date) WHERE activated_booking_id IS NULL AND travel_date IS NOT NULL;
CREATE INDEX IF NOT EXISTS bookings_trip_date_idx ON transit.bookings (trip_id, travel_date);
CREATE INDEX IF NOT EXISTS waitlist_trip_date_idx ON public.waitlist (trip_id, travel_date) WHERE activated_booking_id IS NULL;
COMMIT;
-- Older rows retain NULL dates: their dates cannot be reliably inferred.
