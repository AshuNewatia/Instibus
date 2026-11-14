BEGIN;

CREATE TABLE IF NOT EXISTS transit.shared_trip_requests (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    origin VARCHAR(100) NOT NULL,

    destination VARCHAR(100) NOT NULL,

    departure_local TIMESTAMP NOT NULL,

    created_by INTEGER NOT NULL
        REFERENCES public."User"(user_id),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    status VARCHAR(20) NOT NULL DEFAULT 'Pending'
        CHECK (
            status IN (
                'Pending',
                'Approved',
                'Rejected'
            )
        )
);

CREATE TABLE IF NOT EXISTS transit.shared_request_reservations (
    request_id BIGINT NOT NULL
        REFERENCES transit.shared_trip_requests(id),

    user_id INTEGER NOT NULL
        REFERENCES public."User"(user_id),

    seats INTEGER NOT NULL
        CHECK (seats BETWEEN 1 AND 5),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    PRIMARY KEY (request_id, user_id)
);

CREATE INDEX IF NOT EXISTS shared_requests_lookup
ON transit.shared_trip_requests (
    LOWER(origin),
    LOWER(destination),
    departure_local
);

-- Run after shared-trip-requests.sql and dated-bookings.sql.
-- Links an approved shared request to the dated trip created from it.

ALTER TABLE transit.shared_trip_requests
  ADD COLUMN IF NOT EXISTS trip_id INTEGER
  REFERENCES public.trip_schedule(trip_id) ON DELETE SET NULL;

-- One trip per request, and fast "which request made this trip" lookups.
CREATE UNIQUE INDEX IF NOT EXISTS shared_requests_one_trip
  ON transit.shared_trip_requests (trip_id) WHERE trip_id IS NOT NULL;

-- Speeds up the bus/driver conflict check.
CREATE INDEX IF NOT EXISTS trip_schedule_bus_idx    ON public.trip_schedule (bus_id);
CREATE INDEX IF NOT EXISTS trip_schedule_driver_idx ON public.trip_schedule (d_id);



COMMIT;