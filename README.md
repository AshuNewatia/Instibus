# InstiBus

InstiBus is an IIT Indore campus bus management project built with Next.js and PostgreSQL. It provides trip schedules, bookings, a waitlist, trip requests, payment integration, and an admin portal.

## Requirements

- Node.js 22.13 or later and npm
- PostgreSQL and a database named `instibus`
- A Google OAuth web application
- Razorpay test credentials for testing checkout

## 1. Install dependencies

From the project folder:

```bash
npm install
```

If `npm ci` reports that `package.json` and `package-lock.json` are out of sync, use `npm install`, review the updated lockfile, and commit it along with any intentional dependency changes.

## 2. Set up the database

**Back up any existing database before applying migrations.** `database/fresh-demo.sql` creates tables and sample data: run it only on a new, empty database. Do not run it on an existing InstiBus database.

For a fresh database, run these files in order. You can use pgAdmin's Query Tool or `psql`. Stop and resolve any errors before continuing.

```powershell
psql -U postgres -d instibus -v ON_ERROR_STOP=1 -f database/fresh-demo.sql
psql -U postgres -d instibus -v ON_ERROR_STOP=1 -f database/waitlist-activation.sql
psql -U postgres -d instibus -v ON_ERROR_STOP=1 -f database/dated-bookings.sql
psql -U postgres -d instibus -v ON_ERROR_STOP=1 -f database/payment-gateway.sql
psql -U postgres -d instibus -v ON_ERROR_STOP=1 -f database/announcements.sql
psql -U postgres -d instibus -v ON_ERROR_STOP=1 -f database/shared-trip-requests.sql
psql -U postgres -d instibus -v ON_ERROR_STOP=1 -f database/admin.sql
```

`waitlist-activation.sql` must precede `dated-bookings.sql` on a fresh install. Do not blindly rerun the older waitlist migration on an already migrated database: it recreates a unique index that does not include the travel date and can reject legitimate entries. Existing databases may differ; inspect their migration state, constraints, and data before applying any script.

### Legacy demo records

The fresh demo script inserts bookings and a waitlist entry without travel dates. The date migration deliberately leaves their dates `NULL`. The app flags affected schedules and will not allow dated booking on them until the records are resolved.

Inspect them with:

```sql
SELECT booking_id, user_id, trip_id, travel_date
FROM transit.bookings
WHERE travel_date IS NULL;

SELECT waitlist_id, user_id, trip_id, travel_date
FROM public.waitlist
WHERE travel_date IS NULL AND activated_booking_id IS NULL;
```

Decide how to handle these rows using their actual history. Do not invent travel dates or delete existing records without checking their consequences, including related payments. On a disposable fresh demo database, you may rebuild a clean demo without those sample booking, payment, and waitlist inserts if you want all schedules immediately available.

## 3. Configure environment variables

Copy `.env.example` to `.env.local` and add the missing settings:

```dotenv
PGHOST=localhost
PGPORT=5432
PGDATABASE=instibus
PGUSER=postgres
PGPASSWORD=your_postgres_password

APP_URL=http://localhost:3000
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret
SESSION_SECRET=replace_with_a_long_random_secret
ALLOWED_EMAIL_DOMAIN=iiti.ac.in

RAZORPAY_KEY_ID=your_razorpay_test_key_id
RAZORPAY_KEY_SECRET=your_razorpay_test_key_secret
```

If `DATABASE_URL` is set, it takes precedence over the individual PostgreSQL settings. Keep `.env.local` and all secrets out of Git. For `SESSION_SECRET`, use a cryptographically random value, for example the output of `openssl rand -base64 32`.

In Google Cloud, configure a web OAuth client with this authorized redirect URI:

```text
http://localhost:3000/api/auth/google/callback
```

Change `APP_URL` and the authorized redirect URI together for a different deployment URL. The default allowed email domain is `iiti.ac.in`.

## 4. Run the project

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). To check the production build separately:

```bash
npm run build
```

## 5. Set up an admin

After applying `database/admin.sql`, sign in once with the account that should become an admin. In your SQL tool, replace the sample email and run:

```sql
INSERT INTO transit.admin_users (user_id)
SELECT user_id
FROM public."User"
WHERE lower(email) = lower('your-account@iiti.ac.in')
ON CONFLICT (user_id) DO NOTHING;
```

Verify that the intended user exists and was granted access, then open `/admin`. See `docs/admin.md` for further details; where older documentation conflicts with the current schema or code, check the current files.

## Features and database design

- `public."User"`, `bus`, `driver`, `route`, `stops`, `stop_order`, and `trip_schedule` model users and transport services.
- `transit.bookings` and `transit.payments` hold booking and payment history.
- `public.waitlist` tracks waiting passengers by trip and travel date.
- `transit.booking_cancellations` records cancellations; `transit.active_bookings` excludes cancelled records.
- `transit.shared_trip_requests` and `transit.shared_request_reservations` support shared requests.
- Admin permissions and audit records are stored in `transit.admin_users` and `transit.admin_audit`.
- Triggers maintain seat announcements and record certain database events in `transit.transaction_log`.

## Verify before a demo

Use a disposable test database and Razorpay test credentials. Test a successful booking, payment verification, cancellation before departure, seat availability, a full trip and waitlist, and two users competing for the last seat. Check the database after each step and test admin permissions. A paid cancellation is recorded for support review; the cancellation route does not automatically issue a refund. The payment-verification flow asks users to contact support when a captured payment cannot be safely matched to a booking.

Keep legacy rows, payment records, and refund handling under review; a database transaction does not make a payment gateway call atomic with PostgreSQL. This project should not be treated as production-ready without further end-to-end, concurrency, security, and recovery testing.