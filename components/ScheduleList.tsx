'use client';
import { Clock, Users, ArrowRight } from 'lucide-react';
import type { Schedule } from '@/types/transit';

interface ScheduleListProps {
  schedules?: (Schedule & { arrival_time: string })[];
  loading?: boolean;
  onSelectBus: (schedule: Schedule) => void;
}

export default function ScheduleList({ schedules = [], loading, onSelectBus }: ScheduleListProps) {
  if (loading) {
    return (
      <div className="flex justify-center py-16 text-slate-500">
        Loading bus schedules...
      </div>
    );
  }

  if (schedules.length === 0) {
    return (
      <div className="text-center py-16 text-slate-500 bg-white rounded-xl border max-w-xl mx-auto mt-6">
        No bus schedules match your search.
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-4">
      <h2 className="text-xl font-bold text-slate-800">Available Shuttles</h2>
      <div className="grid gap-4">
        {schedules.map((bus) => (
          <div
            key={bus.id}
            className="bg-white border rounded-xl p-5 shadow-sm hover:shadow transition flex flex-col sm:flex-row justify-between sm:items-center gap-4"
          >
            <div className="space-y-2">
              <div className="flex items-center space-x-2">
                <span className="bg-teal-100 text-teal-600 text-xs font-semibold px-2 py-0.5 rounded">
                  {bus.bus_number}
                </span>
                <span className="text-xs text-slate-500 flex items-center">
                  <Users className="w-3.5 h-3.5 mr-1" />
                  {bus.available_seats} seats left
                </span>
              </div>
              <div className="flex items-center space-x-3 text-slate-800 font-semibold text-lg">
                <span>{bus.route_from}</span>
                <ArrowRight className="w-4 h-4 text-slate-400" />
                <span>{bus.route_to}</span>
              </div>
              <div className="flex items-center space-x-4 text-xs text-slate-500">
                <span className="flex items-center">
                  <Clock className="w-3.5 h-3.5 mr-1" />
                  Dep: {bus.departure_time.slice(0, 5)}
                </span>
                <span>Arr: {bus.arrival_time.slice(0, 5)}</span>
              </div>
            </div>

            <div className="flex sm:flex-col items-center sm:items-end justify-between border-t sm:border-0 pt-3 sm:pt-0">
              <span className="text-xl font-bold text-slate-900">
                ₹{Number(bus.fare).toFixed(2)}
              </span>
              <button
                disabled={bus.available_seats <= 0}
                onClick={() => onSelectBus(bus)}
                className={`mt-2 px-4 py-2 rounded-lg text-sm font-semibold transition ${
                  bus.available_seats > 0
                    ? 'bg-teal-400 text-white hover:bg-teal-600'
                    : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                }`}
              >
                {bus.available_seats > 0 ? 'Book Ticket' : 'Sold Out'}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
