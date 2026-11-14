-- Run after the base InstiBus schema.
-- This script does not automatically make anyone an admin.

BEGIN;

CREATE TABLE IF NOT EXISTS transit.admin_users (
    user_id INTEGER PRIMARY KEY
        REFERENCES public."User"(user_id)
        ON DELETE CASCADE,

    granted_at TIMESTAMPTZ NOT NULL
        DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS transit.admin_audit (
    audit_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    actor_id INTEGER NOT NULL
        REFERENCES public."User"(user_id),

    resource VARCHAR(30) NOT NULL,

    action VARCHAR(20) NOT NULL,

    record_id INTEGER NOT NULL,

    occurred_at TIMESTAMPTZ NOT NULL
        DEFAULT CURRENT_TIMESTAMP
);

COMMIT;