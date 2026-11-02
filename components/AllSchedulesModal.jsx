'use client';
import WeeklySchedule from './WeeklySchedule';

export default function AllSchedulesModal({ isOpen, onClose, schedules = [], loading = false, error, onSelectBus = () => {} }) {
  // The main page now owns the weekly timetable. Keep this component as a
  // lightweight compatibility shell for existing navigation/state.
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/50 backdrop-blur-sm">
      <div className="min-h-screen bg-[#fffdf5] pb-8">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-yellow-100 bg-white/95 px-4 py-4 backdrop-blur">
          <h2 className="text-lg font-black text-slate-950">Weekly Schedule</h2>
          <button onClick={onClose} className="rounded-lg bg-yellow-400 px-4 py-2 text-sm font-bold text-slate-950 hover:bg-yellow-500">
            Close
          </button>
        </div>
        {error ? <p role="alert" className="p-6">{error}</p> : <WeeklySchedule schedules={schedules} loading={loading} onSelectBus={onSelectBus} />}
      </div>
    </div>
  );
}
