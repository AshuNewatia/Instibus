'use client';

import WeeklySchedule from './WeeklySchedule';
import type { Schedule } from '@/types/transit';

interface AllSchedulesModalProps {
  isOpen: boolean;
  onClose: () => void;
  schedules?: Schedule[];
  loading?: boolean;
  error?: string;
  onSelectBus?: (schedule: Schedule) => void;
}

export default function AllSchedulesModal({
  isOpen,
  onClose,
  schedules = [],
  loading = false,
  error,
  onSelectBus = () => {},
}: AllSchedulesModalProps) {
  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="All schedules"
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/50 backdrop-blur-sm"
    >
      <div className="min-h-screen bg-slate-900 pb-8">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-700 bg-slate-900 px-4 py-4">
          <h2 className="text-lg font-black text-white">
            Weekly Schedule
          </h2>

          <button
            onClick={onClose}
            className="rounded-lg bg-teal-300 px-4 py-2 text-sm font-bold text-slate-950 hover:bg-teal-400"
          >
            Close
          </button>
        </div>

        {error ? (
          <p role="alert" className="p-6 text-slate-200">
            {error}
          </p>
        ) : (
          <div className="bg-slate-900">
            <WeeklySchedule
              schedules={schedules}
              loading={loading}
              onSelectBus={onSelectBus}
            />
          </div>
        )}
      </div>
    </div>
  );
}
