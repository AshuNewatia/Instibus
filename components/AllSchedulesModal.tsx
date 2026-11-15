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
      className="fixed inset-0 z-50 overflow-y-auto bg-ink/50"
    >
      <div className="min-h-screen bg-background pb-8 text-ink">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-surface px-4 py-4">
          <h2 className="font-heading text-lg font-bold text-ink">
            Weekly Schedule
          </h2>

          <button
            onClick={onClose}
            className="min-h-11 rounded-[14px] border border-line bg-surface px-4 text-sm font-bold text-ink hover:bg-accent-soft"
          >
            Close
          </button>
        </div>

        {error ? (
          <p role="alert" className="m-4 rounded-[14px] bg-danger-surface p-4 text-danger">
            {error}
          </p>
        ) : (
          <div className="bg-background">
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
