'use client';
import { useEffect, useState } from 'react';
import { X } from 'lucide-react';

export default function AllSchedulesModal({ isOpen, onClose }) {
  const [list, setList] = useState([]);

  useEffect(() => {
    if (isOpen) {
      fetch('/api/schedules')
        .then((res) => res.json())
        .then((data) => setList(Array.isArray(data) ? data : []));
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-xl relative max-h-[85vh] flex flex-col">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"
        >
          <X className="w-5 h-5" />
        </button>
        <h3 className="text-lg font-bold text-slate-900 mb-4">Complete Timetable</h3>

        <div className="overflow-y-auto flex-1 divide-y text-sm">
          {list.map((s) => (
            <div key={s.id} className="py-3 flex justify-between items-center">
              <div>
                <p className="font-semibold text-slate-800">
                  {s.bus_number} &bull; {s.route_from} → {s.route_to}
                </p>
                <p className="text-xs text-slate-500">
                  Dep: {s.departure_time.slice(0, 5)} &bull; Arr: {s.arrival_time.slice(0, 5)}
                </p>
              </div>
              <span className="text-xs font-semibold px-2 py-1 bg-slate-100 rounded text-slate-700">
                {s.available_seats} seats left
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}