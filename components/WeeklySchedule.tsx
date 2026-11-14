'use client';

import { useState } from 'react';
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

const DAYS = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

// Presentation only: pick the nearest occurrence in the existing weekly timetable.
function nextScheduleId(schedules: Schedule[]) {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Kolkata', weekday: 'long', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date());
  const part = (type: string) => parts.find(item => item.type === type)?.value || '';
  const current = DAYS.indexOf(part('weekday')) * 1440 + Number(part('hour')) * 60 + Number(part('minute'));
  let nearest = Infinity;
  let id: number | undefined;
  for (const bus of schedules) {
    const time = /^(\d{2}):(\d{2})/.exec(String(bus.departure_time));
    if (!time || Number(time[1]) > 23 || Number(time[2]) > 59) continue;
    const value = bus.days ?? bus.day_of_week ?? bus.weekday ?? bus.day;
    const days = Array.isArray(value) ? value : String(value || '').split(',');
    for (const day of days) {
      const index = DAYS.findIndex(item => item.slice(0, 3).toLowerCase() === String(day).trim().slice(0, 3).toLowerCase());
      if (index < 0) continue;
      const offset = (index * 1440 + Number(time[1]) * 60 + Number(time[2]) - current + 10080) % 10080;
      if (offset < nearest) { nearest = offset; id = bus.id; }
    }
  }
  return id;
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
  const [day, setDay] = useState('All');
  const nextId = nextScheduleId(schedules);

  const filtered =
    day === 'All'
      ? schedules
      : schedules.filter((bus) => {
          const value =
            bus.days ??
            bus.day_of_week ??
            bus.weekday ??
            bus.day;

          if (!value) {
            return day !== 'Sunday';
          }

          const values = Array.isArray(value)
            ? value
            : String(value).split(',');

          return values.some((item) =>
            String(item)
              .trim()
              .toLowerCase()
              .startsWith(day.slice(0, 3).toLowerCase())
          );
        });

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
        {['All', ...DAYS].map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setDay(item)}
            aria-pressed={day === item}
            className={`rounded-control px-4 py-2 text-sm font-medium transition ${
              day === item
                ? 'day-active'
                : 'text-muted hover:bg-subtle hover:text-ink'
            }`}
          >
            {item}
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
                key={bus.id}
                className={`departure-row ${bus.id === nextId ? 'departure-next' : ''}`}
              >
                <div className="departure-body">
                  {/* Day and bus number */}
                  <div className="departure-service">
                    <span className="departure-day">
                      <CalendarDays className="h-3.5 w-3.5" />

                      {bus.day_of_week || 'Recurring service'}
                      {bus.id === nextId && <span className="next-departure-label">Next departure</span>}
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
                        {isFull ? (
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
                    className={`departure-book-button ${isFull ? (bus.id === nextId ? 'button-primary' : 'button-secondary waitlist-button') : bus.id === nextId ? 'button-primary ticket-button' : 'button-secondary ticket-button ticket-secondary'}`}

                  >
                    {isFull ? 'Join waitlist' : 'Book ticket'}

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