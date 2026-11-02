# InstiBus Transit

A local Next.js and PostgreSQL demo of the IIT Indore campus timetable. Start in the folder containing package.json. Use Node.js 22.13 or later and npm.

## Run on Windows

1. Start your PostgreSQL service. Use your existing instibus database with the nine public tables, transit.bookings and transit.payments. For a fresh database only, run database/fresh-demo.sql in its query tab to create all 11 tables and the sample data.
2. Copy .env.example to .env.local beside package.json. Fill in your local PostgreSQL password and check the host, port, role and database name. An existing DATABASE_URL takes precedence over these settings.
3. Run npm install, then npm run dev. Visit http://localhost:3000.
4. Open Project Data and select Trips. The sample data has 12 trips. The Monday morning shuttle should also appear on the weekly timetable.

## Screens

- Book Trip shows Monday through Saturday, route searches, drivers and ordered stops. Open Weekly Schedule to see the complete timetable while a search is active.
- My Bookings shows one ticket per reserved seat and its recorded payment, if any. New reservations are unpaid. Confirming one writes to transit.bookings and updates the trip in one transaction.
- Trip Requests lets the demo passenger submit requests for a scheduled trip and view their status.
- Project Data shows all 11 tables, including waitlist and other passengers' sample records, with 25 records per page.

This is a local demonstration with a shared demo passenger and a data browser. Use sample records. INSTIBUS_DEMO_USER_ID selects the existing passenger used by bookings and requests. It defaults to 101 (Aarav Patel). For example, 102 has a seeded trip request. Restart the app after changing the environment.

The PDF's check on available_seats requires a positive number. On that schema, reserving the last seat is rejected and the transaction rolls back. The app reads the database's actual constraint; it does not require a migration. Payments shown here are database records, and the app does not process charges.
