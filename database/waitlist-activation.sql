-- Run after the base InstiBus schema.

BEGIN;

-- Remove existing CHECK constraints involving available_seats.
-- This replaces the original rule that required seats > 0.

DO $$
DECLARE
    constraint_record RECORD;
BEGIN
    FOR constraint_record IN
        SELECT conname
        FROM pg_constraint
        WHERE conrelid = 'public.trip_schedule'::regclass
          AND contype = 'c'
          AND pg_get_constraintdef(oid) ~* 'available_seats'
    LOOP
        EXECUTE format(
            'ALTER TABLE public.trip_schedule DROP CONSTRAINT %I',
            constraint_record.conname
        );
    END LOOP;
END $$;

-- A bus can now have zero seats, but not a negative number.

ALTER TABLE public.trip_schedule
ADD CONSTRAINT trip_available_seats_nonnegative
CHECK (available_seats >= 0);

-- Link an assigned waitlist entry to the created booking.

ALTER TABLE public.waitlist
ADD COLUMN IF NOT EXISTS activated_booking_id INTEGER
REFERENCES transit.bookings(booking_id);

-- Prevent a passenger from having two active waitlist entries
-- for the same trip.

CREATE UNIQUE INDEX IF NOT EXISTS waitlist_one_active_entry_per_user_trip
ON public.waitlist (user_id, trip_id)
WHERE activated_booking_id IS NULL;

COMMIT;