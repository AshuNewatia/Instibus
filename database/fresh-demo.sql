-- Run only in a fresh database.
-- Existing tables will cause the transaction to roll back.

BEGIN;

SET LOCAL search_path TO public;

CREATE SCHEMA IF NOT EXISTS transit;

-- 1. Users
-- "User" is written in quotes because USER is a SQL keyword.

CREATE TABLE "User" (
    user_id INT PRIMARY KEY,
    roll_no VARCHAR(20) NOT NULL UNIQUE,
    user_name VARCHAR(100) NOT NULL,
    year INT NOT NULL CHECK (year > 0),
    email VARCHAR(100) NOT NULL UNIQUE
);

-- 2. Drivers

CREATE TABLE driver (
    d_id INT PRIMARY KEY,
    d_name VARCHAR(100) NOT NULL,
    license_no VARCHAR(50) NOT NULL UNIQUE,
    phone_no VARCHAR(15) NOT NULL UNIQUE
);

-- 3. Buses

CREATE TABLE bus (
    bus_id INT PRIMARY KEY,
    bus_no VARCHAR(20) NOT NULL UNIQUE,
    capacity INT NOT NULL CHECK (capacity > 0)
);

-- 4. Routes

CREATE TABLE route (
    route_id INT PRIMARY KEY,
    origin VARCHAR(100) NOT NULL,
    destination VARCHAR(100) NOT NULL,
    fare DECIMAL(8, 2) NOT NULL CHECK (fare >= 0)
);

-- 5. Stops

CREATE TABLE stops (
    stop_id INT PRIMARY KEY,
    stop_name VARCHAR(100) NOT NULL,
    distance DECIMAL(6, 2) NOT NULL CHECK (distance > 0)
);

-- 6. Stop order for each route

CREATE TABLE stop_order (
    route_id INT REFERENCES route(route_id),
    stop_id INT REFERENCES stops(stop_id),
    sequence_no INT NOT NULL,

    PRIMARY KEY (route_id, stop_id),
    UNIQUE (route_id, sequence_no)
);

-- 7. Weekly trip schedules

CREATE TABLE trip_schedule (
    d_id INT NOT NULL REFERENCES driver(d_id),

    trip_id INT PRIMARY KEY,

    dept_time TIME NOT NULL,

    day_of_week VARCHAR(10) NOT NULL
        CHECK (
            day_of_week IN (
                'Monday',
                'Tuesday',
                'Wednesday',
                'Thursday',
                'Friday',
                'Saturday',
                'Sunday'
            )
        ),

    available_seats INT NOT NULL
        CHECK (available_seats > 0),

    bus_id INT NOT NULL REFERENCES bus(bus_id),

    route_id INT NOT NULL REFERENCES route(route_id)
);

-- 8. Bookings

CREATE TABLE transit.bookings (
    booking_id INT PRIMARY KEY,

    booked_at TIMESTAMP NOT NULL
        DEFAULT CURRENT_TIMESTAMP,

    user_id INT NOT NULL REFERENCES "User"(user_id),

    trip_id INT NOT NULL REFERENCES trip_schedule(trip_id)
);

-- 9. Payments

CREATE TABLE transit.payments (
    payment_id INT PRIMARY KEY,

    booking_id INT NOT NULL UNIQUE
        REFERENCES transit.bookings(booking_id),

    amount INT NOT NULL CHECK (amount > 0)
);

-- 10. Trip requests

CREATE TABLE request (
    request_id INT PRIMARY KEY,

    req_location VARCHAR(100) NOT NULL,

    total_req INT NOT NULL CHECK (total_req > 0),

    date_and_time TIMESTAMP NOT NULL,

    status VARCHAR(20) NOT NULL DEFAULT 'Pending'
        CHECK (
            status IN (
                'Pending',
                'Approved',
                'Rejected'
            )
        ),

    user_id INT NOT NULL REFERENCES "User"(user_id),

    trip_id INT NOT NULL REFERENCES trip_schedule(trip_id)
);

-- 11. Waitlist

CREATE TABLE waitlist (
    waitlist_id INT PRIMARY KEY,

    created_at TIMESTAMP NOT NULL
        DEFAULT CURRENT_TIMESTAMP,

    queue_no INT NOT NULL,

    user_id INT NOT NULL REFERENCES "User"(user_id),

    trip_id INT NOT NULL REFERENCES trip_schedule(trip_id)
);

-- Demo users

INSERT INTO "User" (
    user_id,
    roll_no,
    user_name,
    year,
    email
)
VALUES
    (101, 'DEMO101', 'Aarav Patel', 2, 'aarav@example.com'),
    (102, 'DEMO102', 'Meera Shah', 1, 'meera@example.com'),
    (103, 'DEMO103', 'Kabir Verma', 3, 'kabir@example.com'),
    (104, 'DEMO104', 'Riya Sharma', 2, 'riya@example.com');

-- Demo drivers

INSERT INTO driver (
    d_id,
    d_name,
    license_no,
    phone_no
)
VALUES
    (101, 'Demo Driver A', 'DEMO-MP-101', '0000000101'),
    (102, 'Demo Driver B', 'DEMO-MP-102', '0000000102');

-- Demo buses

INSERT INTO bus (
    bus_id,
    bus_no,
    capacity
)
VALUES
    (101, 'IITI-SH-101', 30),
    (102, 'IITI-SH-102', 25);

-- Demo routes

INSERT INTO route (
    route_id,
    origin,
    destination,
    fare
)
VALUES
    (101, 'IIT Indore', 'Bhawarkuan', 30),
    (102, 'Bhawarkuan', 'IIT Indore', 30);

-- Demo stops

INSERT INTO stops (
    stop_id,
    stop_name,
    distance
)
VALUES
    (101, 'Campus Main Gate', 1),
    (102, 'Simrol Bus Stop', 4),
    (103, 'Bhawarkuan Stop', 24);

-- Stop order

INSERT INTO stop_order (
    route_id,
    stop_id,
    sequence_no
)
VALUES
    (101, 101, 1),
    (101, 102, 2),
    (101, 103, 3),

    (102, 103, 1),
    (102, 102, 2),
    (102, 101, 3);

-- Demo weekly schedules

INSERT INTO trip_schedule (
    trip_id,
    d_id,
    bus_id,
    route_id,
    dept_time,
    day_of_week,
    available_seats
)
VALUES
    (101, 101, 101, 101, '08:00', 'Monday', 28),
    (102, 102, 102, 102, '17:30', 'Monday', 24),

    (103, 101, 101, 101, '08:00', 'Tuesday', 30),
    (104, 102, 102, 102, '17:30', 'Tuesday', 25),

    (105, 101, 101, 101, '08:00', 'Wednesday', 30),
    (106, 102, 102, 102, '17:30', 'Wednesday', 25),

    (107, 101, 101, 101, '08:00', 'Thursday', 30),
    (108, 102, 102, 102, '17:30', 'Thursday', 25),

    (109, 101, 101, 101, '08:00', 'Friday', 30),
    (110, 102, 102, 102, '17:30', 'Friday', 25),

    (111, 101, 101, 101, '09:00', 'Saturday', 30),
    (112, 102, 102, 102, '16:00', 'Saturday', 25);

-- Demo bookings

INSERT INTO transit.bookings (
    booking_id,
    user_id,
    trip_id
)
VALUES
    (101, 101, 101),
    (102, 102, 101),
    (103, 103, 102);

-- Demo payment records

INSERT INTO transit.payments (
    payment_id,
    booking_id,
    amount
)
VALUES
    (101, 101, 30),
    (102, 102, 30),
    (103, 103, 30);

-- Demo trip requests

INSERT INTO request (
    request_id,
    req_location,
    total_req,
    date_and_time,
    status,
    user_id,
    trip_id
)
VALUES
    (
        101,
        'Simrol Bus Stop',
        3,
        CURRENT_TIMESTAMP,
        'Pending',
        104,
        103
    ),
    (
        102,
        'Campus Main Gate',
        2,
        CURRENT_TIMESTAMP,
        'Approved',
        102,
        105
    );

-- Demo waitlist entry

INSERT INTO waitlist (
    waitlist_id,
    queue_no,
    user_id,
    trip_id
)
VALUES
    (101, 1, 104, 101);

COMMIT;