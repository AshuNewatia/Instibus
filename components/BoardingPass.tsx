'use client';
import { CheckCircle2, QrCode, X } from 'lucide-react';
import type { BookingConfirmation } from '@/types/transit';

interface BoardingPassProps {
  bookingData: BookingConfirmation;
  onClose: () => void;
}

export default function BoardingPass({ bookingData, onClose }: BoardingPassProps) {
  const { booking, schedule } = bookingData;

  return (
    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl relative border">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="text-center space-y-2">
          <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
          <h3 className="text-xl font-bold text-slate-900">Booking Confirmed!</h3>
          <p className="text-xs text-slate-500">Show this boarding pass at the bus gate</p>
        </div>

        <div className="mt-6 border-t-2 border-dashed border-slate-200 pt-4 space-y-3">
          <div className="flex justify-between text-xs">
            <span className="text-slate-500">Booking Ref</span>
            <span className="font-mono font-bold text-teal-700">{booking.booking_code}</span>
          </div>
          <div className="flex justify-between text-xs">
            <span className="text-slate-500">Passenger</span>
            <span className="font-semibold text-slate-800">{booking.passenger_name}</span>
          </div>
          <div className="flex justify-between text-xs">
            <span className="text-slate-500">ID / Roll No</span>
            <span className="font-semibold text-slate-800">{booking.passenger_id}</span>
          </div>
          <div className="flex justify-between text-xs">
            <span className="text-slate-500">Bus / Departure</span>
            <span className="font-semibold text-slate-800">{schedule.bus_number} &bull; {schedule.departure_time.slice(0, 5)}</span>
          </div>
          <div className="flex justify-between text-xs">
            <span className="text-slate-500">Route</span>
            <span className="font-semibold text-slate-800">{schedule.route_from} → {schedule.route_to}</span>
          </div>
          <div className="flex justify-between text-xs">
            <span className="text-slate-500">Seats Reserved</span>
            <span className="font-semibold text-slate-800">{booking.seat_count}</span>
          </div>
        </div>

        <div className="mt-6 flex flex-col items-center justify-center p-3 bg-slate-50 rounded-xl">
          <QrCode className="w-20 h-20 text-slate-800" />
          <span className="text-[10px] text-slate-400 mt-1 uppercase font-mono">{booking.booking_code}</span>
        </div>
      </div>
    </div>
  );
}
