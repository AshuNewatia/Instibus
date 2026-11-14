'use client';
import ErrorNotice from '@/components/ErrorNotice';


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
import StatusBadge from './StatusBadge';
import LoadingState from './LoadingState';

import { useResource } from '../lib/useResource';

import type {
  Booking,
  Passenger,
} from '@/types/transit';

interface WaitlistEntry {
  travel_date: string | null;
  waitlist_id: number;
  queue_no: number;
  origin: string;
  destination: string;
  day_of_week: string;
  dept_time: string;
}

export default function UserDashboard({
  user,
}: {
  user?: Passenger;
}) {
  const [revision, refresh] = useState(0);

  const waitlist = useResource<WaitlistEntry[]>(
    '/api/waitlist',
    revision
  );

  const {
    data: bookings,
    loading,
    error,
  } = useResource<Booking[]>('/api/bookings', revision);

  const paidCount =
    bookings?.filter((booking) => booking.paid != null).length || 0;

  const pendingCount =
    bookings?.filter((booking) => booking.paid == null).length || 0;

  const waitlistCount = waitlist.data?.length || 0;

  return (
    <section className="min-h-page-min bg-canvas px-4 py-10 text-ink sm:px-6 sm:py-14">
      <div className="mx-auto max-w-6xl">
        {/* Heading */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-medium uppercase tracking-sign text-accent">
              Your journeys
            </p>

            <h1 className="mt-2 text-3xl  tracking-tight sm:text-4xl">
              My bookings
            </h1>

            <p className="mt-2 text-base text-muted">
              {user
                ? `${user.user_name} · ${user.roll_no}`
                : 'View and manage your reserved seats.'}
            </p>
          </div>

          <div className="inline-flex w-fit items-center gap-2 rounded-pill border border-line bg-surface px-4 py-2 text-sm font-medium text-muted">
            <Ticket className="h-4 w-4 text-accent" />

            Your InstiBus ticket wallet
          </div>
        </div>

        {/* Summary cards */}
        <div className="journey-summary">
          <div className="journey-total">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium uppercase tracking-wide text-muted">
                Paid bookings
              </p>

              <CheckCircle2 className="h-5 w-5 text-ink" />
            </div>

            <p className="mt-3 font-mono text-3xl">
              {paidCount}
            </p>
          </div>

          <div className="journey-total">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium uppercase tracking-wide text-muted">
                Payment pending
              </p>

              <Clock3 className="h-5 w-5 text-warning" />
            </div>

            <p className="mt-3 font-mono text-3xl">
              {pendingCount}
            </p>
          </div>

          <div className="journey-total">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium uppercase tracking-wide text-muted">
                Waitlisted trips
              </p>

              <Hourglass className="h-5 w-5 text-warning" />
            </div>

            <p className="mt-3 font-mono text-3xl">
              {waitlistCount}
            </p>
          </div>
        </div>

        {/* Loading and errors */}
        {loading && (
          <LoadingState label="Loading your bookings…" />
        )}

        {error && (
          <ErrorNotice className="mt-8 rounded-panel border p-4 text-base">
            {error}
          </ErrorNotice>
        )}

        {waitlist.error && (
          <ErrorNotice className="mt-5 rounded-panel border p-4 text-base">
            {waitlist.error}
          </ErrorNotice>
        )}

        {/* Waitlist */}
        {!!waitlist.data?.length && (
          <div className="mt-10">
            <div className="mb-4">
              <p className="text-sm font-medium uppercase tracking-sign text-warning">
                Your waitlist
              </p>

              <h2 className="mt-2 text-xl ">
                Waiting for a seat
              </h2>

              <p className="mt-1 text-base text-muted">
                No payment is required until a seat is assigned.
              </p>
            </div>

            <div className="bookings-grid">
              {waitlist.data.map((entry) => (
                <article
                  key={entry.waitlist_id}
                  className="waitlist-card"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <StatusBadge status="Waitlisted" />

                    <span className="text-sm font-medium text-muted">
                      Queue #{entry.queue_no}
                    </span>
                  </div>

                  <div className="mt-5 flex items-center gap-2 text-lg font-medium">
                    <span>{entry.origin}</span>

                    <ArrowRight className="h-4 w-4 shrink-0 text-accent" />

                    <span>{entry.destination}</span>
                  </div>

                  <p className="mt-2 flex items-center gap-2 text-base text-muted">
                    <CalendarDays className="h-4 w-4" />

                    {entry.travel_date || 'Legacy booking: date unavailable'} · {entry.day_of_week}
                    {' · '}
                    {entry.dept_time?.slice(0, 5)}
                  </p>

                  {/* Waitlist status */}
                  <div className="mt-5 rounded-panel border border-line bg-canvas p-4">
                    <div className="flex items-center gap-2 text-sm font-medium text-warning">
                      <span className="h-2 w-2 rounded-pill bg-warning-soft" />
                      Joined waitlist
                    </div>

                    <p className="mt-2 text-sm leading-5 text-muted">
                      Once a seat is assigned, it will appear below as a
                      payment-pending booking.
                    </p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}

        {/* Bookings heading */}
        {!loading && (
          <div className="mb-4 mt-10">
            <p className="text-sm font-medium uppercase tracking-sign text-accent">
              Your tickets
            </p>

            <h2 className="mt-2 text-xl ">
              Reserved journeys
            </h2>
          </div>
        )}

        {/* Empty state */}
        {!loading && bookings?.length === 0 && (
          <div className="rounded-panel border border-dashed border-line bg-surface p-10 text-center sm:p-14">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-panel bg-signal-soft">
              <Ticket className="h-7 w-7 text-accent" />
            </div>

            <h3 className="mt-4 text-lg ">
              No bookings yet
            </h3>

            <p className="mx-auto mt-2 max-w-md text-base leading-6 text-muted">
              Choose a trip from the timetable to reserve your first seat.
            </p>
          </div>
        )}

        {/* Booking cards */}
        <div className="bookings-grid">
          {bookings?.map((booking) => {
            const isPaid = booking.paid != null;

            return (
              <article
                key={booking.booking_id}
                className="booking-card"
              >
                <div className="p-5 sm:p-6">
                  {/* Header */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded-control border border-line bg-canvas px-3 py-1.5 font-mono text-sm font-medium text-muted">
                      IB-{booking.booking_id}
                    </span>

                    <StatusBadge status={isPaid ? 'Paid' : 'Payment pending'} />
                  </div>

                  {/* Route */}
                  <div className="mt-6">
                    <p className="text-label font-medium uppercase tracking-sign text-muted">
                      Journey
                    </p>

                    <div className="mt-2 flex items-center gap-2 text-lg font-medium sm:text-xl">
                      <span>{booking.origin}</span>

                      <ArrowRight className="h-5 w-5 shrink-0 text-accent" />

                      <span>{booking.destination}</span>
                    </div>
                  </div>

                  {/* Trip details */}
                  <div className="booking-facts">
                    <div>
                      <p className="text-label font-medium uppercase tracking-wide text-muted">
                        Departure
                      </p>

                      <p className="booking-departure mt-1 flex items-center gap-1.5 text-base text-ink">
                        <CalendarDays className="h-4 w-4 text-accent" />

                        {booking.travel_date || 'Legacy booking: date unavailable'} · {booking.day_of_week}
                        {' · '}
                        {booking.dept_time?.slice(0, 5)}
                      </p>
                    </div>

                    <div className="text-right">
                      <p className="text-label font-medium uppercase tracking-wide text-muted">
                        {isPaid ? 'Amount paid' : 'Fare'}
                      </p>

                      <p className="mt-1 font-mono text-lg text-ink">
                        ₹{isPaid ? booking.paid : booking.fare}
                      </p>
                    </div>
                  </div>

                  {/* Status explanation */}
                  <p className="mt-4 text-sm leading-5 text-muted">
                    {isPaid
                      ? 'Your payment is recorded. Download your boarding pass below.'
                      : 'Your seat is reserved. Complete payment to download your boarding pass.'}
                  </p>

                  {/* Download / payment */}
                  {isPaid ? (
                    <a
                      href={`/api/boarding-pass/${booking.booking_id}`}
                      download
                      className="button-secondary booking-download mt-4"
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
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}