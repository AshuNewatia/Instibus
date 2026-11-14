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
    <section className="min-h-[75vh] bg-slate-900 px-4 py-10 text-white sm:px-6 sm:py-14">
      <div className="mx-auto max-w-6xl">
        {/* Heading */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-teal-300">
              Your journeys
            </p>

            <h1 className="mt-2 text-3xl font-black tracking-tight sm:text-4xl">
              My bookings
            </h1>

            <p className="mt-2 text-sm text-slate-400">
              {user
                ? `${user.user_name} · ${user.roll_no}`
                : 'View and manage your reserved seats.'}
            </p>
          </div>

          <div className="inline-flex w-fit items-center gap-2 rounded-full border border-slate-700 bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-300">
            <Ticket className="h-4 w-4 text-teal-300" />

            Your InstiBus ticket wallet
          </div>
        </div>

        {/* Summary cards */}
        <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-700 bg-slate-800 p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                Paid bookings
              </p>

              <CheckCircle2 className="h-5 w-5 text-teal-300" />
            </div>

            <p className="mt-3 text-3xl font-black">
              {paidCount}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-700 bg-slate-800 p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                Payment pending
              </p>

              <Clock3 className="h-5 w-5 text-amber-300" />
            </div>

            <p className="mt-3 text-3xl font-black">
              {pendingCount}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-700 bg-slate-800 p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                Waitlisted trips
              </p>

              <Hourglass className="h-5 w-5 text-amber-300" />
            </div>

            <p className="mt-3 text-3xl font-black">
              {waitlistCount}
            </p>
          </div>
        </div>

        {/* Loading and errors */}
        {loading && (
          <div className="mt-8 rounded-2xl border border-slate-700 bg-slate-800 p-8 text-center text-sm text-slate-300">
            Loading your bookings…
          </div>
        )}

        {error && (
          <p
            role="alert"
            className="mt-8 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-200"
          >
            {error}
          </p>
        )}

        {waitlist.error && (
          <p
            role="alert"
            className="mt-5 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-200"
          >
            {waitlist.error}
          </p>
        )}

        {/* Waitlist */}
        {!!waitlist.data?.length && (
          <div className="mt-10">
            <div className="mb-4">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-amber-300">
                Your waitlist
              </p>

              <h2 className="mt-2 text-xl font-black">
                Waiting for a seat
              </h2>

              <p className="mt-1 text-sm text-slate-400">
                No payment is required until a seat is assigned.
              </p>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              {waitlist.data.map((entry) => (
                <article
                  key={entry.waitlist_id}
                  className="rounded-3xl border border-amber-400/20 bg-slate-800 p-5 sm:p-6"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/10 px-3 py-1.5 text-xs font-bold text-amber-300">
                      <Hourglass className="h-3.5 w-3.5" />
                      Waitlisted
                    </span>

                    <span className="text-xs font-semibold text-slate-400">
                      Queue #{entry.queue_no}
                    </span>
                  </div>

                  <div className="mt-5 flex items-center gap-2 text-lg font-extrabold">
                    <span>{entry.origin}</span>

                    <ArrowRight className="h-4 w-4 shrink-0 text-teal-300" />

                    <span>{entry.destination}</span>
                  </div>

                  <p className="mt-2 flex items-center gap-2 text-sm text-slate-400">
                    <CalendarDays className="h-4 w-4" />

                    {entry.travel_date || 'Legacy booking: date unavailable'} · {entry.day_of_week}
                    {' · '}
                    {entry.dept_time?.slice(0, 5)}
                  </p>

                  {/* Waitlist status */}
                  <div className="mt-5 rounded-2xl border border-slate-700 bg-slate-900/50 p-4">
                    <div className="flex items-center gap-2 text-xs font-bold text-amber-200">
                      <span className="h-2 w-2 rounded-full bg-amber-300" />
                      Joined waitlist
                    </div>

                    <p className="mt-2 text-xs leading-5 text-slate-400">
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
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-teal-300">
              Your tickets
            </p>

            <h2 className="mt-2 text-xl font-black">
              Reserved journeys
            </h2>
          </div>
        )}

        {/* Empty state */}
        {!loading && bookings?.length === 0 && (
          <div className="rounded-3xl border border-dashed border-slate-700 bg-slate-800/70 p-10 text-center sm:p-14">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-400/10">
              <Ticket className="h-7 w-7 text-teal-300" />
            </div>

            <h3 className="mt-4 text-lg font-bold">
              No bookings yet
            </h3>

            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-400">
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
                className="overflow-hidden rounded-3xl border border-slate-700 bg-slate-800 shadow-lg shadow-slate-950/10"
              >
                <div className="p-5 sm:p-6">
                  {/* Header */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded-lg border border-slate-700 bg-slate-900/70 px-3 py-1.5 font-mono text-xs font-bold text-slate-300">
                      IB-{booking.booking_id}
                    </span>

                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold ${
                        isPaid
                          ? 'bg-teal-400/10 text-teal-300'
                          : 'bg-amber-400/10 text-amber-300'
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
                    <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
                      Journey
                    </p>

                    <div className="mt-2 flex items-center gap-2 text-lg font-black sm:text-xl">
                      <span>{booking.origin}</span>

                      <ArrowRight className="h-5 w-5 shrink-0 text-teal-300" />

                      <span>{booking.destination}</span>
                    </div>
                  </div>

                  {/* Trip details */}
                  <div className="mt-5 grid grid-cols-2 gap-4 rounded-2xl bg-slate-900/60 p-4">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">
                        Departure
                      </p>

                      <p className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-slate-200">
                        <CalendarDays className="h-4 w-4 text-teal-300" />

                        {booking.travel_date || 'Legacy booking: date unavailable'} · {booking.day_of_week}
                        {' · '}
                        {booking.dept_time?.slice(0, 5)}
                      </p>
                    </div>

                    <div className="text-right">
                      <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">
                        {isPaid ? 'Amount paid' : 'Fare'}
                      </p>

                      <p className="mt-1 text-lg font-black text-white">
                        ₹{isPaid ? booking.paid : booking.fare}
                      </p>
                    </div>
                  </div>

                  {/* Status explanation */}
                  <p className="mt-4 text-xs leading-5 text-slate-400">
                    {isPaid
                      ? 'Your payment is recorded. Download your boarding pass below.'
                      : 'Your seat is reserved. Complete payment to download your boarding pass.'}
                  </p>

                  {/* Download / payment */}
                  {isPaid ? (
                    <a
                      href={`/api/boarding-pass/${booking.booking_id}`}
                      download
                      className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-teal-200 px-4 py-3 text-sm font-bold text-slate-950 transition hover:bg-teal-300"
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