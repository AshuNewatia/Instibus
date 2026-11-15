# Seat announcements and transaction logs

Run `database/announcements.sql` against your InstiBus database after `database/dated-bookings.sql` and `database/payment-gateway.sql`, then restart the application. The migration is repeatable. Existing booking and payment records are preserved. It does not invent announcements for earlier cancellations.

Passengers can cancel dated bookings before departure from My Bookings. A second click confirms the cancellation. Paid cancellations are recorded with `refund_status = 'pending_review'`; support must review and issue refunds separately. The UI states this before cancellation. Cancelled tickets cannot be downloaded or paid again. Admin booking and payment history retains the original records; cancellation status is in `transit.booking_cancellations`.

Each cancellation adds one reopened seat to the announcement for that exact trip and travel date. New bookings, including waitlist promotions, consume those seats. Three cancellations produce 3 seats; the next booking produces 2; the third removes the announcement. Other empty seats do not increase the reopened-seat count. Announcements expire at the scheduled departure in Asia/Kolkata, even when nobody books. The API cleans up expired rows when polled, and the UI also hides them at departure.

The Announcements tab and `/announcements` show current availability. Signed-in pages poll every four seconds and show new or changed announcements for six seconds. Notices can be dismissed; persistent announcements stay until consumed or expired. Booking links open the matching dated trip. Login pages do not show notices.

Database triggers record booking allocations, payments, cancellations and cancellation/refund status updates in `transit.transaction_log` within the same transaction. Rolled-back operations produce no committed event. Gateway refund outcomes are recorded in the same database table. No transaction log files are written.

View logs in **Admin portal → Transaction Logs**. The table shows newest events first, with booking/passenger/trip IDs, amounts, refund status, and expandable event details. Use Refresh for new events and Previous/Next for older records. Only admins can access the table, and it is read-only.

You can also view logs using your SQL extension:

```sql
SELECT id, occurred_at, event, details
FROM transit.transaction_log
ORDER BY id DESC;
```

To verify: cancel three future bookings on one trip/date, confirm the announcement reads 3, book one seat and confirm 2, fill the remaining two and confirm removal. Repeat with another date to verify separation; advance beyond departure and confirm removal. Check that cancelling twice does not increment seats and another passenger cannot cancel your booking. Inspect the events in `transit.transaction_log`.
