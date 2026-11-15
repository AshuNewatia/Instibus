# InstiBus Transit

A local Next.js and PostgreSQL demo of the IIT Indore campus timetable. Start in the folder containing package.json. Use Node.js 22.13 or later and npm.

## Run on Windows

1. Start your PostgreSQL service. Use your existing instibus database with the nine public tables, transit.bookings and transit.payments. For a fresh database only, run database/fresh-demo.sql in its query tab to create all 11 tables and the sample data.
2. Copy .env.example to .env.local beside package.json. Fill in your local PostgreSQL password and check the host, port, role and database name. An existing DATABASE_URL takes precedence over these settings. Also fill in the Google sign-in values described below.
3. Run npm install, then npm run dev. Visit http://localhost:3000.
4. Open Book Trip. The sample data has 12 trips, including a Monday morning shuttle on the weekly timetable.

## Google sign-in

Every page and API route requires a login. To set it up once:

1. In Google Cloud Console go to APIs & Services > Credentials > Create credentials > OAuth client ID, type Web application.
2. Add the authorized redirect URI http://localhost:3000/api/auth/google/callback (add your deployed URL's equivalent later).
3. Put the client ID and secret in .env.local as GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET. Set SESSION_SECRET to the output of openssl rand -base64 32.
4. Restart npm run dev and open http://localhost:3000. You will land on /login.

Only emails ending in ALLOWED_EMAIL_DOMAIN (default iiti.ac.in) can sign in. A person is matched to an existing public."User" row by email; first-time sign-ins get a new row (roll number and year are derived from the email, e.g. ce250004008@iiti.ac.in).

## Screens

Seat cancellation, live announcements, and transaction log setup: [announcements guide](docs/announcements.md). Run `database/announcements.sql` after the existing dated-booking and payment migrations before using this version.

- Book Trip shows Monday through Saturday, route searches, drivers and ordered stops. Open Weekly Schedule to see the complete timetable while a search is active.
- My Bookings shows one ticket per reserved seat and its recorded payment, if any. New reservations are unpaid. Confirming one writes to transit.bookings and updates the trip in one transaction.
- Trip Requests lets the demo passenger submit requests for a scheduled trip and view their status.

This is a local demonstration. Raw database browsing is not available to passengers; the records screen and its generic API have been removed. The protected admin portal is at `/admin`; see [admin setup and file roles](docs/admin.md) before granting an account access. Use sample records. Bookings and requests belong to whoever is signed in; INSTIBUS_DEMO_USER_ID is no longer used.

The PDF's check on available_seats requires a positive number. On that schema, reserving the last seat is rejected and the transaction rolls back. The app reads the database's actual constraint; it does not require a migration. Payments shown here are database records, and the app does not process charges.
