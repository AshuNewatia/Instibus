'use client';

import { useState } from 'react';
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
      className="mx-auto max-w-7xl scroll-mt-44 px-4 py-12 sm:px-6"
    >
      <div className="mb-6 flex flex-col gap-5">
        <div>
          <h2 className="text-2xl font-black text-white">
            Weekly Bus Schedules
          </h2>

          <p className="mt-1 text-sm text-slate-300">
            Select an available trip to reserve your seat.
          </p>
        </div>

        {/* Day filters */}
        <div
          className="flex flex-wrap gap-2 rounded-xl border border-slate-700 bg-slate-800 p-2"
          aria-label="Filter by day"
        >
          {['All', ...DAYS].map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setDay(item)}
              aria-pressed={day === item}
              className={`rounded-lg border px-3.5 py-1.5 text-xs font-bold transition ${
                day === item
                  ? 'border-[#99f6e4] bg-[#99f6e4] text-slate-950 shadow-sm'
                  : 'border-slate-600 bg-slate-800 text-slate-200 hover:border-teal-400'
              }`}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <p className="py-12 text-center text-sm text-slate-300">
          Loading bus schedules…
        </p>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-700 bg-slate-800 p-10 text-center text-sm text-slate-300">
          No trips match this selection. Try another day or search.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((bus) => (
            <article
              key={bus.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-700 bg-slate-800 p-5 shadow-sm transition-shadow hover:shadow-md"
            >
              <div className="space-y-4">
                {/* Day and bus number */}
                <div className="flex items-start justify-between gap-2">
                  <span className="rounded border border-teal-200 bg-teal-50 px-2.5 py-1 text-[11px] font-bold text-teal-900">
                    {bus.day_of_week || 'Recurring service'}
                  </span>

                  <span className="text-xs font-bold text-slate-400">
                    {bus.bus_number}
                  </span>
                </div>

                {/* Departure and route */}
                <div>
                  <div className="text-2xl font-extrabold text-white">
                    {bus.departure_time
                      ? String(bus.departure_time).slice(0, 5)
                      : '--:--'}
                  </div>

                  <div className="mt-1 text-sm font-semibold text-slate-200">
                    {bus.route_from}

                    <span className="mx-1 text-teal-500">→</span>

                    {bus.route_to}
                  </div>
                </div>

                {/* Seats and fare */}
                <div className="flex justify-between border-t border-slate-700 pt-3 text-xs">
                  <div>
                    <span className="block text-[10px] font-bold uppercase text-slate-400">
                      Seats available
                    </span>

                    <span className="text-sm font-black text-white">
                      {bus.available_seats}
                    </span>
                  </div>

                  <div className="text-right">
                    <span className="block text-[10px] font-bold uppercase text-slate-400">
                      Fare
                    </span>

                    <span className="text-sm font-extrabold text-white">
                      ₹{Number(bus.fare).toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>

                {/* Driver and stops */}
                <details className="text-xs text-slate-300">
                  <summary className="cursor-pointer font-semibold">
                    Driver and stops
                  </summary>

                  <p className="mt-2">
                    {bus.driver_name || 'Driver pending'}
                  </p>

                  <p className="mt-1">
                    {bus.stops?.length
                      ? bus.stops.join(' → ')
                      : 'Stops pending'}
                  </p>
                </details>
              </div>

              <button
                type="button"
                disabled={bus.available_seats <= 0}
                onClick={() => onSelectBus(bus)}
                className="mt-6 w-full rounded-lg bg-[#99f6e4] py-2.5 text-xs font-bold text-slate-950 shadow-sm transition hover:bg-[#5eead4] disabled:cursor-not-allowed disabled:bg-slate-600 disabled:text-slate-400"
              >
                {bus.available_seats > 0
                  ? 'Book Ticket'
                  : 'Bus Full'}
              </button>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
