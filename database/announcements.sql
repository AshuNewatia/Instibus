-- Run after dated-bookings.sql and payment-gateway.sql.
BEGIN;
CREATE TABLE IF NOT EXISTS transit.booking_cancellations (
  booking_id integer PRIMARY KEY REFERENCES transit.bookings(booking_id),
  cancelled_at timestamptz NOT NULL DEFAULT now(),
  refund_status text NOT NULL DEFAULT 'not_requested'
);
CREATE OR REPLACE VIEW transit.active_bookings AS
  SELECT b.* FROM transit.bookings b WHERE NOT EXISTS
    (SELECT 1 FROM transit.booking_cancellations c WHERE c.booking_id=b.booking_id);

CREATE SEQUENCE IF NOT EXISTS transit.seat_announcement_version;
CREATE TABLE IF NOT EXISTS transit.seat_announcements (
  trip_id integer NOT NULL REFERENCES public.trip_schedule(trip_id) ON DELETE CASCADE,
  travel_date date NOT NULL,
  seats integer NOT NULL CHECK (seats > 0),
  version bigint NOT NULL DEFAULT nextval('transit.seat_announcement_version'),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (trip_id, travel_date)
);
CREATE TABLE IF NOT EXISTS transit.transaction_log (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  occurred_at timestamptz NOT NULL DEFAULT now(),
  event text NOT NULL,
  details jsonb NOT NULL
);

CREATE OR REPLACE FUNCTION transit.track_booking_event() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE booking transit.bookings%ROWTYPE;
BEGIN
  IF TG_TABLE_NAME = 'booking_cancellations' AND TG_OP = 'INSERT' THEN
    SELECT * INTO booking FROM transit.bookings WHERE booking_id=NEW.booking_id;
    IF booking.travel_date IS NOT NULL AND EXISTS (SELECT 1 FROM public.trip_schedule t
      WHERE t.trip_id=booking.trip_id AND booking.travel_date+t.dept_time > now() AT TIME ZONE 'Asia/Kolkata') THEN
      INSERT INTO transit.seat_announcements(trip_id,travel_date,seats)
        VALUES(booking.trip_id,booking.travel_date,1)
        ON CONFLICT(trip_id,travel_date) DO UPDATE SET seats=transit.seat_announcements.seats+1,
          version=nextval('transit.seat_announcement_version'), updated_at=clock_timestamp();
    END IF;
  ELSIF TG_TABLE_NAME = 'bookings' THEN
    -- Every allocation, including admin waitlist promotion, consumes a reopened seat.
    DELETE FROM transit.seat_announcements WHERE trip_id=NEW.trip_id AND travel_date=NEW.travel_date AND seats=1;
    UPDATE transit.seat_announcements SET seats=seats-1,version=nextval('transit.seat_announcement_version'),updated_at=clock_timestamp()
      WHERE trip_id=NEW.trip_id AND travel_date=NEW.travel_date;
  END IF;
  INSERT INTO transit.transaction_log(event,details)
    VALUES(TG_TABLE_NAME || '.' || lower(TG_OP),to_jsonb(NEW));
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS instibus_booking_event ON transit.bookings;
CREATE TRIGGER instibus_booking_event AFTER INSERT ON transit.bookings FOR EACH ROW EXECUTE FUNCTION transit.track_booking_event();
DROP TRIGGER IF EXISTS instibus_cancellation_event ON transit.booking_cancellations;
CREATE TRIGGER instibus_cancellation_event AFTER INSERT OR UPDATE ON transit.booking_cancellations FOR EACH ROW EXECUTE FUNCTION transit.track_booking_event();
DROP TRIGGER IF EXISTS instibus_payment_event ON transit.payments;
CREATE TRIGGER instibus_payment_event AFTER INSERT OR UPDATE ON transit.payments FOR EACH ROW EXECUTE FUNCTION transit.track_booking_event();
COMMIT;
