'use client';

import { useEffect, useState } from 'react';
import LoadingState from './LoadingState';

import {
  ArrowRight,
  BusFront,
  CalendarDays,
  Clock3,
  MapPin,
  Users,
  CircleX,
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

// Highlight the nearest upcoming dated departure in Indian Standard Time.
function nextScheduleKey(schedules: Schedule[], now: number) {
  let nearest = Infinity;
  let key: string | undefined;
  for (const bus of schedules) {
    if (!bus.travel_date || bus.legacy_unresolved) continue;
    const time = /^(\d{2}):(\d{2})/.exec(String(bus.departure_time));
    if (!time || Number(time[1]) > 23 || Number(time[2]) > 59) continue;
    const departure = Date.parse(`${bus.travel_date}T${time[1]}:${time[2]}:00+05:30`);
    if (Number.isFinite(departure) && departure >= now && departure < nearest) {
      nearest = departure;
      key = `${bus.id}:${bus.travel_date}`;
    }
  }
  return key;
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
  const [now, setNow] = useState<number | null>(null);
  const nextKey = now === null ? undefined : nextScheduleKey(schedules, now);

  useEffect(() => {
    const updateDates = () => {
      const next = upcomingDates();
      setNow(Date.now());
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
      className="mx-auto max-w-7xl scroll-mt-44 px-4 py-8 sm:px-6"
    >
      {/* Heading */}
      <div className="mb-7 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-sm font-medium uppercase tracking-sign text-accent">
            The campus timetable
          </p>

          <h2 className="mt-2 text-2xl  tracking-tight text-ink sm:text-3xl">
            Departures
          </h2>

          <p className="mt-2 text-base text-muted">
            Choose a trip to reserve a seat or join its waitlist.
          </p>
        </div>

        {!loading && (
          <div className="inline-flex w-fit items-center gap-2 rounded-pill border border-line bg-surface px-4 py-2 text-sm font-medium text-muted">
            <BusFront className="h-4 w-4 text-accent" />

            {filtered.length}{' '}
            {filtered.length === 1 ? 'trip' : 'trips'} found
          </div>
        )}
      </div>

      {/* Day filter */}
      <div
        className="day-filter"
        aria-label="Filter by day"
      >
        {dates.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setSelectedDate(item.key)}
            aria-pressed={selectedDate === item.key}
            className={`rounded-control px-4 py-2 text-sm font-medium transition ${
              selectedDate === item.key
                ? 'day-active'
                : 'text-muted hover:bg-subtle hover:text-ink'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Loading state */}
      {loading ? (
        <LoadingState label="Loading bus schedules…" />
      ) : filtered.length === 0 ? (
        <div className="rounded-panel border border-dashed border-line bg-surface p-12 text-center">
          <BusFront className="mx-auto h-9 w-9 text-muted" />

          <h3 className="mt-4  text-ink">
            No trips found
          </h3>

          <p className="mt-2 text-base text-muted">
            Try another day or change your route search.
          </p>
        </div>
      ) : (
        <div className="departure-board">
          {filtered.map((bus) => {
            const seats = Number(bus.available_seats);

            const waiting = Number(bus.waiting_count || 0);

            const isFull = seats <= 0;

            const isAlmostFull = seats > 0 && seats <= 5;

            return (
              <article
                key={`${bus.id}:${bus.travel_date}`}
                className={`departure-row ${`${bus.id}:${bus.travel_date}` === nextKey ? 'departure-next' : ''}`}
              >
                <div className="departure-body">
                  {/* Day and bus number */}
                  <div className="departure-service">
                    <span className="departure-day">
                      <CalendarDays className="h-3.5 w-3.5" />

                      {selected?.label || bus.day_of_week || 'Recurring service'}
                      {`${bus.id}:${bus.travel_date}` === nextKey && <span className="next-departure-label">Next departure</span>}
                    </span>

                    <span className="inline-flex items-center gap-1.5 text-sm font-medium text-muted">
                      <BusFront className="h-4 w-4" />

                      {bus.bus_number}
                    </span>
                  </div>

                  {/* Departure time */}
                  <div className="departure-clock">
                    <p className="flex items-center gap-1.5 text-label font-medium uppercase tracking-sign text-muted">
                      <Clock3 className="h-3.5 w-3.5" />

                      Departure
                    </p>

                    <p className="departure-time">
                      {bus.departure_time
                        ? String(bus.departure_time).slice(0, 5)
                        : '--:--'}
                    </p>
                  </div>

                  {/* Route */}
                  <div className="departure-route">
                    <span>{bus.route_from}</span>

                    <ArrowRight className="h-4 w-4 shrink-0 text-accent" />

                    <span>{bus.route_to}</span>
                  </div>

                  {/* Seats and fare */}
                  <div className="departure-availability">
                    <div>
                      <p className="text-label font-medium uppercase tracking-wider text-muted">
                        Availability
                      </p>

                      <div className="mt-2">
                        {bus.legacy_unresolved ? (
                          <span className="status-badge bg-warning-soft text-warning">Availability pending review</span>
                        ) : isFull ? (
                          <span className="status-badge status-danger">
                            <CircleX size={14} aria-hidden="true" />Bus full
                          </span>
                        ) : (
                          <span
                            className={`status-badge seat-availability ${
                              isAlmostFull
                                ? 'bg-warning-soft text-warning'
                                : 'text-ink'
                            }`}
                          >
                            <Users size={14} aria-hidden="true" />{seats}{' '}
                            {seats === 1 ? 'seat' : 'seats'} left
                          </span>
                        )}
                      </div>

                      {waiting > 0 && (
                        <p className="mt-2 flex items-center gap-1.5 text-sm font-medium text-warning">
                          <Users className="h-3.5 w-3.5" />

                          {waiting} waiting
                        </p>
                      )}
                    </div>

                    <div className="text-right">
                      <p className="text-label font-medium uppercase tracking-wider text-muted">
                        Fare
                      </p>

                      <p className="mt-1 text-xl font-medium text-ink">
                        ₹{Number(bus.fare).toLocaleString('en-IN')}
                      </p>

                      <p className="text-label text-muted">
                        per seat
                      </p>
                    </div>
                  </div>

                  {/* Driver and stops */}
                  <details className="departure-details">
                    <summary className="cursor-pointer px-3 py-2.5 font-medium transition hover:text-accent">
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
                <div className="departure-action">
                  <button
                    type="button"
                    onClick={() => onSelectBus(bus)}
                    disabled={bus.legacy_unresolved}
                    className={`departure-book-button ${isFull ? (`${bus.id}:${bus.travel_date}` === nextKey ? 'button-primary' : 'button-secondary waitlist-button') : `${bus.id}:${bus.travel_date}` === nextKey ? 'button-primary ticket-button' : 'button-secondary ticket-button ticket-secondary'}`}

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