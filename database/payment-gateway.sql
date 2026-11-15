-- Run after the base InstiBus schema
-- and before using Razorpay checkout.

BEGIN;

-- Store the Razorpay order ID for the booking.

ALTER TABLE transit.bookings
ADD COLUMN IF NOT EXISTS razorpay_order_id TEXT;

-- Store the checkout amount in paise.

ALTER TABLE transit.bookings
ADD COLUMN IF NOT EXISTS checkout_amount_paise INTEGER;

-- Store the Razorpay payment ID.

ALTER TABLE transit.payments
ADD COLUMN IF NOT EXISTS razorpay_payment_id TEXT;

-- The current checkout flow stores orders on payments for retry-safe verification.
ALTER TABLE transit.payments
ADD COLUMN IF NOT EXISTS razorpay_order_id TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS instibus_unique_payment_order
ON transit.payments (razorpay_order_id)
WHERE razorpay_order_id IS NOT NULL;

-- Support decimal amounts in rupees.

ALTER TABLE transit.payments
ALTER COLUMN amount TYPE NUMERIC(12, 2);

-- Prevent the same Razorpay order from being used twice.

CREATE UNIQUE INDEX IF NOT EXISTS instibus_unique_razorpay_order
ON transit.bookings (razorpay_order_id)
WHERE razorpay_order_id IS NOT NULL;

-- Prevent the same Razorpay payment from being recorded twice.

CREATE UNIQUE INDEX IF NOT EXISTS instibus_unique_razorpay_payment
ON transit.payments (razorpay_payment_id)
WHERE razorpay_payment_id IS NOT NULL;

-- Allow only one recorded payment per booking.

CREATE UNIQUE INDEX IF NOT EXISTS instibus_unique_booking_payment
ON transit.payments (booking_id);

ALTER TABLE transit.payments
ADD COLUMN IF NOT EXISTS razorpay_order_id TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS payments_razorpay_order_id_unique
ON transit.payments (razorpay_order_id)
WHERE razorpay_order_id IS NOT NULL;

COMMIT;
