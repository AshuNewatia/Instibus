-- Run after waitlist-activation.sql and dated-bookings.sql.
-- Adds booking cancellation. A cancelled booking is removed from transit.bookings (so every
-- seat count in the app is automatically correct) and archived here, including what was paid,
-- so refunds / cancellation charges can be added later without losing any information.
BEGIN;

-- Used by the Razorpay checkout flow; harmless if it already exists.
ALTER TABLE transit.payments ADD COLUMN IF NOT EXISTS razorpay_order_id TEXT;

CREATE TABLE IF NOT EXISTS transit.cancelled_bookings (
    cancellation_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    -- The original booking id. No foreign key: the live booking row is deleted.
    booking_id INTEGER NOT NULL UNIQUE,

    user_id INTEGER NOT NULL REFERENCES public."User"(user_id),
    trip_id INTEGER NOT NULL REFERENCES public.trip_schedule(trip_id),
    travel_date DATE,
    booked_at TIMESTAMP,
    cancelled_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    -- What the passenger had paid (NULL if the booking was unpaid).
    amount_paid NUMERIC(12, 2),
    razorpay_order_id TEXT,
    razorpay_payment_id TEXT,

    -- No money is moved by cancellation yet. 'pending' = paid, refund still to be handled.
    refund_status VARCHAR(20) NOT NULL DEFAULT 'not_applicable'
        CHECK (refund_status IN ('not_applicable', 'pending', 'refunded'))
);

CREATE INDEX IF NOT EXISTS cancelled_bookings_user_idx ON transit.cancelled_bookings (user_id);
CREATE INDEX IF NOT EXISTS cancelled_bookings_refund_idx
    ON transit.cancelled_bookings (refund_status) WHERE refund_status = 'pending';

COMMIT;
