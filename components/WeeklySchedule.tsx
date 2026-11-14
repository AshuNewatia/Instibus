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
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-teal-300">
            Find your ride
          </p>

          <h2 className="mt-2 text-2xl font-black tracking-tight text-white sm:text-3xl">
            Weekly bus schedules
          </h2>

          <p className="mt-2 text-sm text-slate-400">
            Choose a date to see its recurring trips.
          </p>
        </div>

        {!loading && (
          <div className="inline-flex w-fit items-center gap-2 rounded-full border border-slate-700 bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-300">
            <BusFront className="h-4 w-4 text-teal-300" />

            {filtered.length}{' '}
            {filtered.length === 1 ? 'trip' : 'trips'} found
          </div>
        )}
      </div>

      {/* Day filter */}
      <div
        className="mb-7 flex flex-wrap gap-2 rounded-2xl border border-slate-700/80 bg-slate-800/70 p-2"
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
                ? 'bg-teal-200 text-slate-950 shadow-sm'
                : 'text-slate-300 hover:bg-slate-700 hover:text-white'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Loading state */}
      {loading ? (
        <div className="rounded-2xl border border-slate-700 bg-slate-800 p-12 text-center">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-slate-600 border-t-teal-300" />

          <p className="mt-4 text-sm text-slate-300">
            Loading bus schedules…
          </p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-700 bg-slate-800/70 p-12 text-center">
          <BusFront className="mx-auto h-9 w-9 text-slate-500" />

          <h3 className="mt-4 font-bold text-white">
            No trips found
          </h3>

          <p className="mt-2 text-sm text-slate-400">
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
                className="group flex flex-col justify-between overflow-hidden rounded-3xl border border-slate-700/80 bg-slate-800 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-teal-500/50 hover:shadow-xl hover:shadow-slate-950/20"
              >
                <div className="p-5 sm:p-6">
                  {/* Day and bus number */}
                  <div className="flex items-start justify-between gap-3">
                    <span className="inline-flex items-center gap-1.5 rounded-lg border border-teal-200/20 bg-teal-200/10 px-3 py-1.5 text-[11px] font-bold text-teal-200">
                      <CalendarDays className="h-3.5 w-3.5" />

                      {selected?.label || bus.day_of_week || 'Recurring service'}
                    </span>

                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400">
                      <BusFront className="h-4 w-4" />

                      {bus.bus_number}
                    </span>
                  </div>

                  {/* Departure time */}
                  <div className="mt-6">
                    <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
                      <Clock3 className="h-3.5 w-3.5" />

                      Departure
                    </p>

                    <p className="mt-1 text-3xl font-black tracking-tight text-white">
                      {bus.departure_time
                        ? String(bus.departure_time).slice(0, 5)
                        : '--:--'}
                    </p>
                  </div>

                  {/* Route */}
                  <div className="mt-4 flex items-center gap-2 text-sm font-bold text-slate-200">
                    <span>{bus.route_from}</span>

                    <ArrowRight className="h-4 w-4 shrink-0 text-teal-400" />

                    <span>{bus.route_to}</span>
                  </div>

                  {/* Seats and fare */}
                  <div className="mt-6 grid grid-cols-2 gap-4 border-t border-slate-700 pt-5">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Availability
                      </p>

                      <div className="mt-2">
                        {bus.legacy_unresolved ? (
                          <span className="text-xs font-bold text-amber-300">Availability pending review</span>
                        ) : isFull ? (
                          <span className="inline-flex rounded-full bg-rose-400/10 px-2.5 py-1 text-xs font-bold text-rose-300">
                            Bus full
                          </span>
                        ) : (
                          <span
                            className={`inline-flex rounded-full px-2.5 py-1 text-xs font-bold ${
                              isAlmostFull
                                ? 'bg-amber-400/10 text-amber-300'
                                : 'bg-teal-400/10 text-teal-300'
                            }`}
                          >
                            {seats}{' '}
                            {seats === 1 ? 'seat' : 'seats'} left
                          </span>
                        )}
                      </div>

                      {waiting > 0 && (
                        <p className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-amber-300">
                          <Users className="h-3.5 w-3.5" />

                          {waiting} waiting
                        </p>
                      )}
                    </div>

                    <div className="text-right">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Fare
                      </p>

                      <p className="mt-1 text-xl font-black text-white">
                        ₹{Number(bus.fare).toLocaleString('en-IN')}
                      </p>

                      <p className="text-[11px] text-slate-400">
                        per seat
                      </p>
                    </div>
                  </div>

                  {/* Driver and stops */}
                  <details className="mt-5 rounded-xl border border-slate-700 bg-slate-900/40 text-xs text-slate-300">
                    <summary className="cursor-pointer px-3 py-2.5 font-semibold transition hover:text-teal-200">
                      Driver and stops
                    </summary>

                    <div className="space-y-2 border-t border-slate-700 px-3 py-3">
                      <p>
                        <span className="text-slate-500">
                          Driver:
                        </span>{' '}

                        {bus.driver_name || 'Driver pending'}
                      </p>

                      <p className="flex items-start gap-1.5">
                        <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-400" />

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
                    className={`flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold transition disabled:cursor-not-allowed disabled:opacity-50 ${
                      isFull
                        ? 'border border-amber-300/40 bg-amber-300/10 text-amber-200 hover:bg-amber-300/20'
                        : 'bg-teal-200 text-slate-950 hover:bg-teal-300'
                    }`}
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