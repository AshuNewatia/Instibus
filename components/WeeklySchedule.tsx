'use client';

import { useEffect, useState } from 'react';

import {
  ArrowRight,
  BusFront,
  CalendarDays,
  Clock3,
  MapPin,
  Users,
} from 'lucide-react';

import type { Schedule } from '@/types/transit';

function upcomingDates() {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
  const part = (name: string) => parts.find((item) => item.type === name)?.value || '';
  const today = new Date(`${part('year')}-${part('month')}-${part('day')}T00:00:00Z`);
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(today);
    date.setUTCDate(today.getUTCDate() + index);
    return {
      key: date.toISOString().slice(0, 10),
      day: date.toLocaleDateString('en-IN', { weekday: 'long', timeZone: 'UTC' }),
      label: `${date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })} ${date.toLocaleDateString('en-IN', { weekday: 'long', timeZone: 'UTC' })}`,
    };
  });
}

interface WeeklyScheduleProps {
  schedules?: Schedule[];
  loading?: boolean;
  onSelectBus: (schedule: Schedule) => void;
}

export default function WeeklySchedule({
  schedules = [],
  loading,
  onSelectBus,
}: WeeklyScheduleProps) {
  const [dates, setDates] = useState<ReturnType<typeof upcomingDates>>([]);
  const [selectedDate, setSelectedDate] = useState('');

  useEffect(() => {
    const updateDates = () => {
      const next = upcomingDates();
      setDates(next);
      setSelectedDate((current) => next.some((date) => date.key === current) ? current : next[0].key);
    };
    updateDates();
    const timer = window.setInterval(updateDates, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const selected = dates.find((date) => date.key === selectedDate);
  const filtered = selected ? schedules.filter((bus) => bus.travel_date === selected.key) : [];

  return (
    <section
      id="schedules-section"
      className="mx-auto max-w-7xl scroll-mt-44 px-4 py-12 sm:px-6"
    >
      {/* Heading */}
      <div className="mb-7 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-accent">
            Find your ride
          </p>

          <h2 className="mt-2 font-heading text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            Weekly bus schedules
          </h2>

          <p className="mt-2 text-base text-muted">
            Choose a date to see its recurring trips.
          </p>
        </div>

        {!loading && (
          <div className="inline-flex w-fit items-center gap-2 rounded-lg border border-line bg-surface px-4 py-2 text-sm font-semibold text-muted">
            <BusFront className="h-4 w-4 text-accent" />

            {filtered.length}{' '}
            {filtered.length === 1 ? 'trip' : 'trips'} found
          </div>
        )}
      </div>

      {/* Day filter */}
      <div
        className="mb-7 flex flex-wrap gap-2 rounded-2xl border border-line bg-surface p-2"
        aria-label="Filter by day"
      >
        {dates.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setSelectedDate(item.key)}
            aria-pressed={selectedDate === item.key}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
              selectedDate === item.key
                ? 'bg-accent text-on-accent'
                : 'text-muted hover:bg-accent-soft hover:text-ink'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Loading state */}
      {loading ? (
        <div className="rounded-2xl border border-line bg-surface p-12 text-center">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-line border-t-accent" />

          <p className="mt-4 text-base text-muted">
            Loading bus schedules…
          </p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line bg-surface p-12 text-center">
          <BusFront className="mx-auto h-9 w-9 text-muted" />

          <h3 className="mt-4 font-heading font-bold text-ink">
            No trips found
          </h3>

          <p className="mt-2 text-base text-muted">
            Try another day or change your route search.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((bus) => {
            const seats = Number(bus.available_seats);

            const waiting = Number(bus.waiting_count || 0);

            const isFull = seats <= 0;

            const isAlmostFull = seats > 0 && seats <= 5;

            return (
              <article
                key={`${bus.id}-${bus.travel_date}`}
                className="group first:border-accent first:bg-accent-soft/30 flex flex-col justify-between overflow-hidden rounded-2xl border border-line bg-surface transition hover:-translate-y-0.5 hover:border-accent"
              >
                <div className="p-5 sm:p-6">
                  {/* Day and bus number */}
                  <div className="flex items-start justify-between gap-3">
                    <span className="inline-flex items-center gap-1.5 rounded-lg border border-accent px-3 py-1.5 text-xs font-bold text-accent">
                      <CalendarDays className="h-3.5 w-3.5" />

                      {selected?.label || bus.day_of_week || 'Recurring service'}
                    </span>

                    <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted">
                      <BusFront className="h-4 w-4" />

                      {bus.bus_number}
                    </span>
                  </div>

                  {/* Departure time */}
                  <div className="mt-6">
                    <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.16em] text-muted">
                      <Clock3 className="h-3.5 w-3.5" />

                      Departure
                    </p>

                    <p className="mt-1 font-mono text-3xl font-bold tabular-nums tracking-tight text-ink">
                      {bus.departure_time
                        ? String(bus.departure_time).slice(0, 5)
                        : '--:--'}
                    </p>
                  </div>

                  {/* Route */}
                  <div className="mt-4 flex items-center gap-2 text-base font-bold text-ink">
                    <span>{bus.route_from}</span>

                    <ArrowRight className="h-4 w-4 shrink-0 text-accent" />

                    <span>{bus.route_to}</span>
                  </div>

                  {/* Seats and fare */}
                  <div className="mt-6 grid grid-cols-2 gap-4 border-t border-line pt-5">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-muted">
                        Availability
                      </p>

                      <div className="mt-2">
                        {bus.legacy_unresolved ? (
                          <span className="text-xs font-bold text-warn">Availability pending review</span>
                        ) : isFull ? (
                          <span className="inline-flex items-center gap-1.5 rounded-lg border border-danger bg-danger-surface px-2.5 py-1 text-xs font-bold text-danger">
                            <BusFront className="h-3.5 w-3.5" />
                            Bus full
                          </span>
                        ) : (
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-lg border border-line px-2.5 py-1 text-xs font-bold ${
                              isAlmostFull
                                ? 'bg-warn-surface text-warn'
                                : 'bg-accent-soft text-accent'
                            }`}
                          >
                            <BusFront className="h-3.5 w-3.5" />
                            {seats}{' '}
                            {seats === 1 ? 'seat' : 'seats'} left
                          </span>
                        )}
                      </div>

                      {waiting > 0 && (
                        <p className="mt-2 flex items-center gap-1.5 text-sm font-semibold text-warn">
                          <Users className="h-3.5 w-3.5" />

                          {waiting} waiting
                        </p>
                      )}
                    </div>

                    <div className="text-right">
                      <p className="text-xs font-bold uppercase tracking-wider text-muted">
                        Fare
                      </p>

                      <p className="mt-1 font-mono text-xl font-bold tabular-nums text-ink">
                        ₹{Number(bus.fare).toLocaleString('en-IN')}
                      </p>

                      <p className="text-xs text-muted">
                        per seat
                      </p>
                    </div>
                  </div>

                  {/* Driver and stops */}
                  <details className="mt-5 rounded-[14px] border border-line bg-background text-sm text-muted">
                    <summary className="cursor-pointer px-3 py-2.5 font-semibold transition hover:text-accent">
                      Driver and stops
                    </summary>

                    <div className="space-y-2 border-t border-line px-3 py-3">
                      <p>
                        <span className="text-muted">
                          Driver:
                        </span>{' '}

                        {bus.driver_name || 'Driver pending'}
                      </p>

                      <p className="flex items-start gap-1.5">
                        <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" />

                        <span>
                          {bus.stops?.length
                            ? bus.stops.join(' → ')
                            : 'Stops pending'}
                        </span>
                      </p>
                    </div>
                  </details>
                </div>

                {/* Button */}
                <div className="px-5 pb-5 sm:px-6 sm:pb-6">
                  <button
                    type="button"
                    onClick={() => onSelectBus(bus)}
                    disabled={bus.legacy_unresolved}
                    className="ticket-button flex min-h-12 w-full items-center justify-center gap-2 px-5 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {bus.legacy_unresolved ? 'Unavailable until records are reviewed' : isFull ? 'Join waitlist' : 'Book ticket'}

                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
