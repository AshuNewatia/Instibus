import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';

import pool from '@/lib/db';
import { getUserId, unauthorized } from '@/lib/session';

export const runtime = 'nodejs';

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const userId = await getUserId();

  if (!userId) {
    return unauthorized();
  }

  const { id } = await context.params;
  const bookingId = Number(id);

  if (
    !/^\d+$/.test(id) ||
    !Number.isSafeInteger(bookingId) ||
    bookingId < 1
  ) {
    return Response.json(
      { error: 'Invalid booking ID.' },
      { status: 400 }
    );
  }

  try {
    const { rows: [ticket] } = await pool.query(
      `SELECT
         b.booking_id,
         to_char(b.travel_date, 'YYYY-MM-DD') AS travel_date,
         u.user_name,
         u.roll_no,
         r.origin,
         r.destination,
         t.day_of_week,
         t.dept_time,
         bus.bus_no,
         p.amount
       FROM transit.active_bookings b
       JOIN public."User" u USING (user_id)
       JOIN public.trip_schedule t USING (trip_id)
       JOIN public.bus bus USING (bus_id)
       JOIN public.route r USING (route_id)
       JOIN transit.payments p USING (booking_id)
       WHERE b.booking_id = $1
         AND b.user_id = $2`,
      [bookingId, userId]
    );

    if (!ticket) {
      return Response.json(
        { error: 'Paid booking not found.' },
        { status: 404 }
      );
    }

    const pdf = await PDFDocument.create();

    const page = pdf.addPage([595, 420]);

    const font = await pdf.embedFont(StandardFonts.Helvetica);
    const bold = await pdf.embedFont(StandardFonts.HelveticaBold);

    page.drawRectangle({
      x: 0,
      y: 330,
      width: 595,
      height: 90,
      color: rgb(0.05, 0.12, 0.16),
    });

    page.drawText('INSTIBUS  |  BOARDING PASS', {
      x: 40,
      y: 370,
      size: 20,
      font: bold,
      color: rgb(1, 1, 1),
    });

    page.drawText('PAID', {
      x: 505,
      y: 370,
      size: 13,
      font: bold,
      color: rgb(0.4, 0.9, 0.75),
    });

    const clean = (value: unknown) =>
      String(value ?? '')
        .replace(/[^\x20-\x7E\xA0-\xFF]/g, '?')
        .slice(0, 90);

    const lines = [
      ['Ticket ID', `IB-${ticket.booking_id}`],
      ['Passenger', ticket.user_name],
      ['Roll number', ticket.roll_no],
      ['Route', `${ticket.origin} to ${ticket.destination}`],
      ['Bus', ticket.bus_no],
      [
        'Departure',
        `${ticket.travel_date || 'Date unavailable'} (${ticket.day_of_week}) at ${String(ticket.dept_time).slice(0, 5)}`,
      ],
      ['Fare paid', `INR ${ticket.amount}`],
    ];

    lines.forEach(([label, value], index) => {
      const y = 295 - index * 34;

      page.drawText(label, {
        x: 40,
        y,
        size: 11,
        font,
        color: rgb(0.3, 0.35, 0.38),
      });

      page.drawText(clean(value), {
        x: 175,
        y,
        size: 12,
        font: bold,
        maxWidth: 375,
        color: rgb(0.06, 0.12, 0.15),
      });
    });

    page.drawText(
      'Verify ticket ID and travel date against the booking record.',
      {
        x: 40,
        y: 35,
        size: 9,
        font,
        color: rgb(0.35, 0.4, 0.42),
      }
    );

    const bytes = await pdf.save();

    return new Response(new Uint8Array(bytes), {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition':
          `attachment; filename="InstiBus-IB-${bookingId}.pdf"`,
        'Cache-Control': 'private, no-store',
      },
    });
  } catch (error) {
    console.error('Boarding pass failed', error);

    return Response.json(
      { error: 'Could not generate boarding pass.' },
      { status: 500 }
    );
  }
}