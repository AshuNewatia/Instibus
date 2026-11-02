'use client';

import { useMemo } from 'react';
import { ArrowRight, CalendarDays, MapPin, Users } from 'lucide-react';

const DAYS = [
  { key: 'monday', label: 'Monday', short: 'Mon' },
  { key: 'tuesday', label: 'Tuesday', short: 'Tue' },
  { key: 'wednesday', label: 'Wednesday', short: 'Wed' },
  { key: 'thursday', label: 'Thursday', short: 'Thu' },
  { key: 'friday', label: 'Friday', short: 'Fri' },
  { key: 'saturday', label: 'Saturday', short: 'Sat' },
];

function normaliseDay(value) {
  return String(value || '').trim().toLowerCase().replace(/\s+/g, '');
}

function runsOnDay(schedule, day) {
  const value = schedule.day_of_week ?? schedule.weekday ?? schedule.day;

  if (Array.isArray(schedule.days)) {
    return schedule.days.map(normaliseDay).includes(day.key);
  }

  if (value) {
    const values = Array.isArray(value) ? value : String(value).split(',');
    return values.some((item) => {
      const normalised = normaliseDay(item);
      return normalised === day.key || normalised === day.short.toLowerCase() || normalised.startsWith(day.key);
    });
  }

  // Existing schedule rows have no weekday column, so keep them visible as
  // recurring campus services. If day_of_week is added later, this UI uses it.
  return true;
}

function formatTime(value) {
  return value ? String(value).slice(0, 5) : '--:--';
}

export default function WeeklySchedule({ schedules = [], loading, onSelectBus }) {
  const scheduleByDay = useMemo(() => {
    return DAYS.reduce((acc, day) => {
      acc[day.key] = schedules
        .filter((schedule) => runsOnDay(schedule, day))
        .sort((a, b) => String(a.departure_time || '').localeCompare(String(b.departure_time || '')));
      return acc;
    }, {});
  }, [schedules]);

  if (loading) {
    return (
      <section className="mx-auto max-w-7xl px-4 py-10">
        <div className="rounded-3xl border border-yellow-200 bg-white p-10 text-center shadow-sm">
          <div className="mx-auto mb-3 h-9 w-9 animate-spin rounded-full border-4 border-yellow-100 border-t-yellow-500" />
          <p className="text-sm font-medium text-slate-500">Loading weekly timetable...</p>
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 md:py-10">
      <div className="mb-7 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-yellow-100 px-3 py-1 text-xs font-black uppercase tracking-wider text-yellow-800">
            <CalendarDays className="h-3.5 w-3.5" /> Weekly timetable
          </div>
          <h2 className="text-2xl font-black tracking-tight text-slate-950 md:text-3xl">Monday to Saturday</h2>
          <p className="mt-1 text-sm text-slate-500">All campus shuttle departures, organised by day.</p>
        </div>
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
          <span className="h-2.5 w-2.5 rounded-full bg-yellow-400" /> Regular campus service
        </div>
      </div>

      <div className="overflow-x-auto rounded-3xl border border-yellow-200 bg-yellow-50/60 p-2 shadow-sm">
        <div className="grid min-w-[1080px] grid-cols-6 gap-2">
          {DAYS.map((day) => {
            const daySchedules = scheduleByDay[day.key];
            return (
              <div key={day.key} className="min-h-[360px] overflow-hidden rounded-2xl border border-slate-200 bg-white">
                <div className="border-b border-yellow-200 bg-gradient-to-b from-yellow-300 to-yellow-200 px-3 py-3">
                  <div className="text-[11px] font-black uppercase tracking-widest text-yellow-900">{day.short}</div>
                  <div className="mt-0.5 text-sm font-extrabold text-slate-950">{day.label}</div>
                  <div className="mt-1 text-[10px] font-semibold text-slate-600">{daySchedules.length} trips</div>
                </div>

                <div className="space-y-2 p-2">
                  {daySchedules.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-slate-200 px-3 py-8 text-center">
                      <CalendarDays className="mx-auto mb-2 h-5 w-5 text-slate-300" />
                      <p className="text-[11px] font-semibold text-slate-400">No trips</p>
                    </div>
                  ) : (
                    daySchedules.map((bus) => (
                      <article key={bus.id} className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm transition hover:-translate-y-0.5 hover:border-yellow-300 hover:shadow-md">
                        <div className="flex items-center justify-between gap-2">
                          <span className="rounded-md bg-slate-950 px-1.5 py-1 text-[10px] font-black text-yellow-300">{bus.bus_number}</span>
                          <span className="text-base font-black text-slate-950">{formatTime(bus.departure_time)}</span>
                        </div>

                        <div className="mt-3 space-y-1.5">
                          <div className="flex items-start gap-1.5 text-[11px] font-bold leading-4 text-slate-700">
                            <MapPin className="mt-0.5 h-3 w-3 shrink-0 text-yellow-600" />
                            <span className="line-clamp-2">{bus.route_from}</span>
                          </div>
                          <div className="pl-0.5"><ArrowRight className="h-3 w-3 rotate-90 text-yellow-500" /></div>
                          <div className="flex items-start gap-1.5 text-[11px] font-bold leading-4 text-slate-700">
                            <MapPin className="mt-0.5 h-3 w-3 shrink-0 text-yellow-600" />
                            <span className="line-clamp-2">{bus.route_to}</span>
                          </div>
                        </div>

                        <div className="mt-3 border-t border-slate-100 pt-2 text-[10px] text-slate-400">
                          <div className="flex items-center justify-between">
                            <span className="flex items-center gap-1">Seats left</span>
                            <span className="flex items-center gap-1"><Users className="h-3 w-3" /> {bus.available_seats}</span>
                          </div>
                        </div>

                        <details className="mt-2 text-xs text-slate-600">
                          <summary className="cursor-pointer font-semibold">Driver and stops</summary>
                          <p className="mt-1">{bus.driver_name}</p>
                          <p>{bus.stops?.length ? bus.stops.join(' → ') : 'Stops pending'}</p>
                        </details>
                        <button
                          disabled={bus.available_seats <= 0}
                          onClick={() => onSelectBus(bus)}
                          className={`mt-3 w-full rounded-lg px-2 py-2 text-[11px] font-extrabold transition ${
                            bus.available_seats > 0
                              ? 'bg-yellow-400 text-slate-950 hover:bg-yellow-500'
                              : 'cursor-not-allowed bg-slate-100 text-slate-400'
                          }`}
                        >
                          {bus.available_seats > 0 ? `Book · ₹${Number(bus.fare).toLocaleString('en-IN')}` : 'Sold out'}
                        </button>
                      </article>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
      <p className="mt-3 text-center text-[11px] text-slate-400 md:hidden">Swipe horizontally to view all six days.</p>
    </section>
  );
}
