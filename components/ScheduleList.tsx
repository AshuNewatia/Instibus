'use client';
import { Clock, Users, ArrowRight, CircleAlert } from 'lucide-react';
import type { Schedule } from '@/types/transit';

interface ScheduleListProps {
  schedules?: (Schedule & { arrival_time: string })[];
  loading?: boolean;
  onSelectBus: (schedule: Schedule) => void;
}

export default function ScheduleList({ schedules = [], loading, onSelectBus }: ScheduleListProps) {
  if (loading) {
    return (
      <div className="flex justify-center py-16 text-muted">
        Loading bus schedules...
      </div>
    );
  }

  if (schedules.length === 0) {
    return (
      <div className="mx-auto mt-6 max-w-xl rounded-2xl border border-dashed border-line bg-surface py-16 text-center text-muted">
        No bus schedules match your search.
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-4 px-4 py-8">
      <h2 className="font-heading text-xl font-bold text-ink">Available Shuttles</h2>
      <div className="grid gap-4">
        {schedules.map((bus) => (
          <div
            key={bus.id}
            className="flex flex-col justify-between gap-4 rounded-2xl border border-line bg-surface p-5 transition hover:border-accent sm:flex-row sm:items-center"
          >
            <div className="space-y-2">
              <div className="flex items-center space-x-2">
                <span className="rounded-lg border border-line bg-accent-soft px-2 py-1 text-xs font-semibold text-accent">
                  {bus.bus_number}
                </span>
                <span className="flex items-center text-sm text-muted">
                  <Users className="w-3.5 h-3.5 mr-1" />
                  {bus.available_seats} seats left
                </span>
              </div>
              <div className="flex items-center space-x-3 text-base font-bold text-ink">
                <span>{bus.route_from}</span>
                <ArrowRight className="w-4 h-4 text-accent" />
                <span>{bus.route_to}</span>
              </div>
              <div className="flex items-center space-x-4 font-mono text-sm tabular-nums text-muted">
                <span className="flex items-center">
                  <Clock className="w-3.5 h-3.5 mr-1" />
                  Dep: {bus.departure_time.slice(0, 5)}
                </span>
                <span>Arr: {bus.arrival_time.slice(0, 5)}</span>
              </div>
            </div>

            <div className="flex sm:flex-col items-center sm:items-end justify-between border-t sm:border-0 pt-3 sm:pt-0">
              <span className="font-mono text-xl font-bold tabular-nums text-ink">
                ₹{Number(bus.fare).toFixed(2)}
              </span>
              <button
                disabled={bus.available_seats <= 0}
                onClick={() => onSelectBus(bus)}
                className={`mt-2 min-h-12 rounded-[14px] px-5 text-sm font-bold transition ${
                  bus.available_seats > 0
                    ? 'ticket-button bg-accent text-on-accent hover:brightness-95'
                    : 'border border-danger bg-danger-surface text-danger cursor-not-allowed'
                }`}
              >
                {bus.available_seats <= 0 && <CircleAlert className="mr-1 inline h-4 w-4 align-middle" />}
                {bus.available_seats > 0 ? 'Book Ticket' : 'Sold Out'}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
