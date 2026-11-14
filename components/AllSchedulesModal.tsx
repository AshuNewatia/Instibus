'use client';
import ErrorNotice from '@/components/ErrorNotice';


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
      className="fixed inset-0 z-50 overflow-y-auto bg-overlay"
    >
      <div className="all-schedules-panel min-h-screen bg-canvas pb-8">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-canvas px-4 py-4">
          <h2 className="text-lg  text-ink">
            Weekly Schedule
          </h2>

          <button
            onClick={onClose}
            className="button-secondary"
          >
            Close
          </button>
        </div>

        {error ? (
          <ErrorNotice className="p-6">
            {error}
          </ErrorNotice>
        ) : (
          <div className="bg-canvas">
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
