'use client';

import { useState } from 'react';

import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Download,
  Hourglass,
  Ticket,
} from 'lucide-react';

import PayBooking from './PayBooking';

import { useResource } from '../lib/useResource';

import type {
  Booking,
  Passenger,
  Schedule,
} from '@/types/transit';

interface WaitlistEntry {
  travel_date: string | null;
  waitlist_id: number;
  schedule_id: number;
  origin: string;
  destination: string;
  day_of_week: string;
  dept_time: string;
  bus_number: string;
  fare: number | string;
  // Free seats right now. Any waitlisted passenger may pay for one; the first to pay gets it.
  open_seats: number;
  waiting_count: number;
}

interface UserDashboardProps {
  user?: Passenger;
  // Bumped by the page after a payment so this list reloads.
  refreshKey?: number;
  // Opens the normal payment dialog for a seat that has opened up on a waitlisted trip.
  onPaySeat?: (trip: Schedule) => void;
  // Called after a booking is cancelled so the timetable can reload too.
  onChanged?: () => void;
}

// A trip that has not departed yet (India time). Used only to decide whether to show Cancel;
// the server enforces the rule.
function hasNotDeparted(date: string | null, time: string | undefined) {
  if (!date || !time) return false;
  return new Date(`${date}T${time.slice(0, 5)}:00+05:30`).getTime() > Date.now();
}

export default function UserDashboard({
  user,
  refreshKey = 0,
  onPaySeat,
  onChanged,
}: UserDashboardProps) {
  const [localRevision, refresh] = useState(0);
  const revision = localRevision + refreshKey;
  const [cancelling, setCancelling] = useState<number | null>(null);
  const [notice, setNotice] = useState('');
  const [cancelError, setCancelError] = useState('');

  const waitlist = useResource<WaitlistEntry[]>(
    '/api/waitlist',
    revision
  );

  const {
    data: bookings,
    loading,
    error,
  } = useResource<Booking[]>('/api/bookings', revision);

  async function cancelBooking(booking: Booking) {
    const paid = booking.paid != null;

    const confirmed = window.confirm(
      paid
        ? `Cancel booking IB-${booking.booking_id}?\n\nYou paid ₹${booking.paid}. Refunds are not automatic yet: your cancellation is recorded as "refund pending" and will be handled separately. The seat is released to passengers on the waitlist.`
        : `Cancel booking IB-${booking.booking_id}? Your seat will be released.`
    );

    if (!confirmed) return;

    setCancelling(booking.booking_id);
    setNotice('');
    setCancelError('');

    try {
      const response = await fetch('/api/bookings/cancel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ booking_id: booking.booking_id }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Could not cancel the booking.');
      }

      setNotice(
        result.refund_pending
          ? `Booking IB-${booking.booking_id} cancelled. Your ₹${result.amount_paid} payment is marked refund pending.`
          : `Booking IB-${booking.booking_id} cancelled.`
      );

      refresh((value) => value + 1);
      onChanged?.();
    } catch (failure) {
      setCancelError(
        failure instanceof Error ? failure.message : 'Could not cancel the booking.'
      );
    } finally {
      setCancelling(null);
    }
  }

  // The payment dialog takes a timetable row, so build one from the waitlist entry.
  function payForOpenSeat(entry: WaitlistEntry) {
    if (!onPaySeat || !entry.travel_date) return;

    onPaySeat({
      id: entry.schedule_id,
      day_of_week: entry.day_of_week,
      travel_date: entry.travel_date,
      legacy_unresolved: false,
      departure_time: entry.dept_time,
      available_seats: entry.open_seats,
      waiting_count: entry.waiting_count,
      bus_number: entry.bus_number,
      route_from: entry.origin,
      route_to: entry.destination,
      fare: entry.fare,
      driver_name: '',
      stops: [],
    });
  }

  const paidCount =
    bookings?.filter((booking) => booking.paid != null).length || 0;

  const pendingCount =
    bookings?.filter((booking) => booking.paid == null).length || 0;

  const waitlistCount = waitlist.data?.length || 0;

  return (
    <section className="min-h-[75vh] bg-background px-4 py-10 text-ink sm:px-6 sm:py-14">
      <div className="mx-auto max-w-6xl">
        {/* Heading */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-accent">
              Your journeys
            </p>

            <h1 className="mt-2 font-heading text-3xl font-bold tracking-tight sm:text-4xl">
              My bookings
            </h1>

            <p className="mt-2 text-base text-muted">
              {user
                ? `${user.user_name} · ${user.roll_no}`
                : 'View and manage your reserved seats.'}
            </p>
          </div>

          <div className="inline-flex w-fit items-center gap-2 rounded-lg border border-line bg-surface px-4 py-2 text-sm font-semibold text-muted">
            <Ticket className="h-4 w-4 text-accent" />

            Your InstiBus ticket wallet
          </div>
        </div>

        {/* Summary cards */}
        <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-line bg-surface p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                Paid bookings
              </p>

              <CheckCircle2 className="h-5 w-5 text-ink" />
            </div>

            <p className="mt-3 font-mono text-3xl font-bold tabular-nums text-ink">
              {paidCount}
            </p>
          </div>

          <div className="rounded-2xl border border-line bg-surface p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                Payment pending
              </p>

              <Clock3 className="h-5 w-5 text-warn" />
            </div>

            <p className="mt-3 font-mono text-3xl font-bold tabular-nums text-ink">
              {pendingCount}
            </p>
          </div>

          <div className="rounded-2xl border border-line bg-surface p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                Waitlisted trips
              </p>

              <Hourglass className="h-5 w-5 text-warn" />
            </div>

            <p className="mt-3 font-mono text-3xl font-bold tabular-nums text-ink">
              {waitlistCount}
            </p>
          </div>
        </div>

        {/* Loading and errors */}
        {loading && (
          <div className="mt-8 rounded-2xl border border-line bg-surface p-8 text-center text-base text-muted">
            Loading your bookings…
          </div>
        )}

        {error && (
          <p
            role="alert"
            className="mt-8 rounded-[14px] border border-danger bg-danger-surface p-4 text-sm text-danger"
          >
            {error}
          </p>
        )}

        {waitlist.error && (
          <p
            role="alert"
            className="mt-5 rounded-[14px] border border-danger bg-danger-surface p-4 text-sm text-danger"
          >
            {waitlist.error}
          </p>
        )}

        {notice && (
          <p
            role="status"
            className="mt-5 rounded-[14px] border border-line bg-accent-soft p-4 text-sm text-ink"
          >
            {notice}
          </p>
        )}

        {cancelError && (
          <p
            role="alert"
            className="mt-5 rounded-[14px] border border-danger bg-danger-surface p-4 text-sm text-danger"
          >
            {cancelError}
          </p>
        )}

        {/* Waitlist */}
        {!!waitlist.data?.length && (
          <div className="mt-10">
            <div className="mb-4">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-warn">
                Your waitlist
              </p>

              <h2 className="mt-2 font-heading text-xl font-bold text-ink">
                Waiting for a seat
              </h2>

              <p className="mt-1 text-base text-muted">
                No payment is needed to wait. When a seat opens up, you can
                pay for it here.
              </p>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              {waitlist.data.map((entry) => (
                <article
                  key={entry.waitlist_id}
                  className="rounded-2xl border border-warn bg-surface p-5 sm:p-6"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-lg border border-warn bg-warn-surface px-3 py-1.5 text-xs font-bold text-warn">
                      <Hourglass className="h-3.5 w-3.5" />
                      Waitlisted
                    </span>

                    <span className="text-sm font-semibold text-muted">
                      {entry.waiting_count} waiting
                    </span>
                  </div>

                  <div className="mt-5 flex items-center gap-2 font-heading text-lg font-bold text-ink">
                    <span>{entry.origin}</span>

                    <ArrowRight className="h-4 w-4 shrink-0 text-accent" />

                    <span>{entry.destination}</span>
                  </div>

                  <p className="mt-2 flex items-center gap-2 font-mono text-sm tabular-nums text-muted">
                    <CalendarDays className="h-4 w-4" />

                    {entry.travel_date || 'Legacy booking: date unavailable'} · {entry.day_of_week}
                    {' · '}
                    {entry.dept_time?.slice(0, 5)}
                  </p>

                  {/* Waitlist status */}
                  {entry.open_seats > 0 ? (
                    <div className="mt-5 rounded-2xl border border-accent bg-accent-soft p-4">
                      <div className="flex items-center gap-2 text-sm font-bold text-accent">
                        <CheckCircle2 className="h-4 w-4" />
                        {entry.open_seats === 1
                          ? 'A seat is open'
                          : `${entry.open_seats} seats are open`}
                      </div>

                      <p className="mt-2 text-sm leading-6 text-ink">
                        Seats are open to everyone on this waitlist, and the
                        first to pay gets one.
                      </p>

                      <button
                        type="button"
                        onClick={() => payForOpenSeat(entry)}
                        className="mt-3 min-h-12 w-full rounded-[14px] bg-accent px-5 text-base font-bold text-on-accent"
                      >
                        Pay ₹{Number(entry.fare).toFixed(2)} for this seat
                      </button>
                    </div>
                  ) : (
                    <div className="mt-5 rounded-2xl border border-line bg-background p-4">
                      <div className="flex items-center gap-2 text-sm font-bold text-warn">
                        <Clock3 className="h-4 w-4" />
                        Joined waitlist
                      </div>

                      <p className="mt-2 text-sm leading-6 text-muted">
                        If someone cancels, a seat opens here and you can pay
                        for it. Check back, or reload this page.
                      </p>
                    </div>
                  )}
                </article>
              ))}
            </div>
          </div>
        )}

        {/* Bookings heading */}
        {!loading && (
          <div className="mb-4 mt-10">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-accent">
              Your tickets
            </p>

            <h2 className="mt-2 font-heading text-xl font-bold text-ink">
              Reserved journeys
            </h2>
          </div>
        )}

        {/* Empty state */}
        {!loading && bookings?.length === 0 && (
          <div className="rounded-2xl border border-dashed border-line bg-surface p-10 text-center sm:p-14">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-accent-soft">
              <Ticket className="h-7 w-7 text-accent" />
            </div>

            <h3 className="mt-4 font-heading text-lg font-bold text-ink">
              No bookings yet
            </h3>

            <p className="mx-auto mt-2 max-w-md text-base leading-6 text-muted">
              Choose a trip from the timetable to reserve your first seat.
            </p>
          </div>
        )}

        {/* Booking cards */}
        <div className="grid gap-4 md:grid-cols-2">
          {bookings?.map((booking) => {
            const isPaid = booking.paid != null;

            return (
              <article
                key={booking.booking_id}
                className="overflow-hidden rounded-2xl border border-line bg-surface"
              >
                <div className="p-5 sm:p-6">
                  {/* Header */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded-lg border border-line bg-background px-3 py-1.5 font-mono text-xs font-bold tabular-nums text-muted">
                      IB-{booking.booking_id}
                    </span>

                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold ${
                        isPaid
                          ? 'border border-line bg-surface text-ink'
                          : 'border border-warn bg-warn-surface text-warn'
                      }`}
                    >
                      {isPaid ? (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Paid
                        </>
                      ) : (
                        <>
                          <Clock3 className="h-3.5 w-3.5" />
                          Payment pending
                        </>
                      )}
                    </span>
                  </div>

                  {/* Route */}
                  <div className="mt-6">
                    <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">
                      Journey
                    </p>

                    <div className="mt-2 flex items-center gap-2 font-heading text-lg font-bold text-ink sm:text-xl">
                      <span>{booking.origin}</span>

                      <ArrowRight className="h-5 w-5 shrink-0 text-accent" />

                      <span>{booking.destination}</span>
                    </div>
                  </div>

                  {/* Trip details */}
                  <div className="mt-5 grid grid-cols-2 gap-4 rounded-2xl border border-line bg-background p-4">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wide text-muted">
                        Departure
                      </p>

                      <p className="mt-1 flex items-center gap-1.5 font-mono text-sm font-semibold tabular-nums text-ink">
                        <CalendarDays className="h-4 w-4 text-accent" />

                        {booking.travel_date || 'Legacy booking: date unavailable'} · {booking.day_of_week}
                        {' · '}
                        {booking.dept_time?.slice(0, 5)}
                      </p>
                    </div>

                    <div className="text-right">
                      <p className="text-xs font-bold uppercase tracking-wide text-muted">
                        {isPaid ? 'Amount paid' : 'Fare'}
                      </p>

                      <p className="mt-1 font-mono text-lg font-bold tabular-nums text-ink">
                        ₹{isPaid ? booking.paid : booking.fare}
                      </p>
                    </div>
                  </div>

                  {/* Status explanation */}
                  <p className="mt-4 text-sm leading-6 text-muted">
                    {isPaid
                      ? 'Your payment is recorded. Download your boarding pass below.'
                      : 'Your seat is reserved. Complete payment to download your boarding pass.'}
                  </p>

                  {/* Download / payment */}
                  {isPaid ? (
                    <a
                      href={`/api/boarding-pass/${booking.booking_id}`}
                      download
                      className="mt-4 flex min-h-12 w-full items-center justify-center gap-2 rounded-[14px] bg-accent px-5 text-sm font-bold text-on-accent"
                    >
                      <Download className="h-4 w-4" />
                      Download boarding pass
                    </a>
                  ) : (
                    <PayBooking
                      booking={booking}
                      onPaid={() =>
                        refresh((value) => value + 1)
                      }
                    />
                  )}

                  {hasNotDeparted(booking.travel_date, booking.dept_time) && (
                    <button
                      type="button"
                      disabled={cancelling === booking.booking_id}
                      onClick={() => void cancelBooking(booking)}
                      className="mt-3 min-h-11 w-full rounded-[14px] border border-danger px-4 py-2.5 text-sm font-bold text-danger transition hover:bg-danger-surface disabled:opacity-50"
                    >
                      {cancelling === booking.booking_id
                        ? 'Cancelling…'
                        : 'Cancel booking'}
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
