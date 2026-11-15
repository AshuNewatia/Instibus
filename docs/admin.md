# Admin portal

The portal is at `/admin`. It uses existing Google sign-in. Admin access is stored in PostgreSQL, not in `.env`, the browser, or a hardcoded email list. No new password is introduced: Google authenticates the person, and the database determines their admin permission.

## First setup — run these yourself after reviewing the SQL

1. Apply the additive migration from the repo folder:

   ```powershell
   psql -U postgres -d instibus -v ON_ERROR_STOP=1 -f database/admin.sql
   ```

2. Sign in to InstiBus with the Google account that should become admin. This creates its passenger row if needed.
3. In your database query tool, replace the placeholder with that account's email and run:

   ```sql
   INSERT INTO transit.admin_users (user_id)
   SELECT user_id FROM public."User"
   WHERE lower(email) = lower('your-account@iiti.ac.in')
   ON CONFLICT (user_id) DO NOTHING;
   ```

   `INSERT 0 1` grants access. `INSERT 0 0` means the account was already an admin or the email did not match an existing user. Verify the row before continuing.

4. Refresh the passenger page. Admin accounts get an Admin portal link. You can also visit `/admin` directly.

To revoke access, delete the corresponding row from `transit.admin_users`. Admin APIs check membership on every request; writes check it again inside the transaction. Changing a browser value cannot grant permission.

The migration preserves existing tables and records. It creates only `transit.admin_users` and `transit.admin_audit`. It has not been applied automatically.

## Capabilities and boundaries

- Transaction Logs: view booking, payment, cancellation and refund events from `transit.transaction_log`, newest first with pagination and expandable details. Apply `database/announcements.sql` first. This section is read-only and requires admin access.

- Buses, drivers, routes and schedules: create, edit and delete. Foreign keys block deleting records in use. Capacity checks include existing bookings; stale edits fail instead of overwriting newer values.
- A booked trip cannot change bus, route, day or departure. A route with bookings cannot change endpoints or fare. Create a new route/trip for a different service.
- Bookings, payments, passengers, stops and stop order: read-only, with 25 records per page. Payment records are not gateway reconciliation; this portal cannot charge or refund money.
- Requests: approve or reject only Pending requests. Approval records a decision, not a new trip. Add a departure separately if needed.
- Waitlist: add an existing passenger, remove an entry, or promote the first passenger for a trip to one reservation. Promotion does not create a payment or charge. The existing schema may reject the last-seat update because it requires `available_seats > 0`; the entire operation rolls back and preserves the queue.
- Every successful mutation writes the actor, action, resource, record ID and time to `transit.admin_audit` in the same transaction. Audit rows contain no passwords or API secrets. No public endpoint grants admin roles or exposes the audit table.

## Security and verification

All admin APIs enforce authentication and database-backed authorization. Writes require same-origin JSON, bounded body size and server-side field validation. SQL values use parameters; SQL identifiers come only from fixed server definitions. Responses are not cached publicly. APP_URL must match the browser origin when running behind a proxy. Existing Google session expiration, database TLS configuration and passenger route policies are unchanged by this feature.

Run `node tests/admin.test.cjs` for isolated tests with mocked auth/database and `node node_modules/typescript/bin/tsc --noEmit --incremental false` for type checking. These do not load `.env`. A live database and browser check is still needed after applying the migration and granting an account.

## Files

| File | Role |
| --- | --- |
| `app/admin/page.tsx` | Server-side entry and access check; renders the portal or access/setup message. |
| `components/admin/AdminPortal.tsx` | Admin navigation, totals, paginated tables, edit dialog and action buttons. |
| `app/api/admin/[resource]/route.ts` | Protected GET/POST entry points for allowed admin sections. |
| `lib/admin/auth.ts` | Reuses Google session identity, checks database membership and returns safe errors. |
| `lib/admin/resources.ts` | Shared display labels and form definitions; contains no database credentials or table names. |
| `lib/admin/validation.ts` | Runtime field/ID validation and same-origin, JSON and body-size checks. |
| `lib/admin/service.ts` | Fixed SQL queries, transactions, safe updates, queue handling and audit writes. |
| `types/admin.ts` | Shared TypeScript contracts for identities, records, resources and forms. |
| `lib/db.ts` | Typed PostgreSQL pool and client types shared by the admin server code. |
| `database/admin.sql` | Additive admin permission and audit tables. |
| `tests/admin.test.cjs` | Isolated authorization, validation and transaction tests with synthetic data. |
| `app/api/passenger/route.js` | Adds the current passenger's `is_admin` flag; handles unapplied admin setup safely. |
| `types/transit.ts` | Types the optional `is_admin` passenger flag. |
| `components/Header.tsx` | Shows the portal link only when the current passenger is an admin. |
| `docs/admin.md` | Setup, limits, verification and file-by-file documentation. |

The deleted generic passenger database browser remains removed. Admin records are served only by the protected endpoints above.
