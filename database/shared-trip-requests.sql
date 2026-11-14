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

COMMIT;