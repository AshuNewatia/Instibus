-- Allow the final seat to be reserved. Run once on the existing database.
BEGIN;
DO $$ DECLARE c record; BEGIN
  FOR c IN SELECT conname FROM pg_constraint WHERE conrelid = 'public.trip_schedule'::regclass
    AND contype = 'c' AND pg_get_constraintdef(oid) ~* 'available_seats'
  LOOP EXECUTE format('ALTER TABLE public.trip_schedule DROP CONSTRAINT %I', c.conname); END LOOP;
END $$;
ALTER TABLE public.trip_schedule ADD CONSTRAINT trip_available_seats_nonnegative CHECK (available_seats >= 0);
-- Preserve the originating queue for audit and prevent the same reservation from being assigned twice.
ALTER TABLE public.waitlist ADD COLUMN IF NOT EXISTS activated_booking_id integer REFERENCES transit.bookings(booking_id);
CREATE UNIQUE INDEX IF NOT EXISTS waitlist_one_active_entry_per_user_trip ON public.waitlist(user_id, trip_id) WHERE activated_booking_id IS NULL;
COMMIT;
