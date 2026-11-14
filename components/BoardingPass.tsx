'use client';

import { CheckCircle2, X } from 'lucide-react';

import type { BookingConfirmation } from '@/types/transit';

interface BoardingPassProps {
  bookingData: BookingConfirmation;
  onClose: () => void;
}

export default function BoardingPass({
  bookingData,
  onClose,
}: BoardingPassProps) {
  const { booking, schedule } = bookingData;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
      <div className="relative w-full max-w-sm rounded-3xl border bg-white p-6 shadow-2xl">
        <button
          onClick={onClose}
          aria-label="Close reservation details"
          className="absolute right-4 top-4 text-slate-400 hover:text-slate-600"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="space-y-2 text-center">
          <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-500" />

          <h3 className="text-xl font-bold text-slate-900">
            Reservation created
          </h3>

          <p className="text-xs text-slate-500">
            Payment is pending. Go to My Bookings to pay and download
            your boarding pass.
          </p>
        </div>

        <div className="mt-6 space-y-3 border-t-2 border-dashed border-slate-200 pt-4">
          <div className="flex justify-between text-xs">
            <span className="text-slate-500">
              Booking Ref
            </span>

            <span className="font-mono font-bold text-teal-700">
              {booking.booking_code}
            </span>
          </div>

          <div className="flex justify-between text-xs">
            <span className="text-slate-500">
              Passenger
            </span>

            <span className="font-semibold text-slate-800">
              {booking.passenger_name}
            </span>
          </div>

          <div className="flex justify-between text-xs">
            <span className="text-slate-500">
              ID / Roll No
            </span>

            <span className="font-semibold text-slate-800">
              {booking.passenger_id}
            </span>
          </div>

          <div className="flex justify-between text-xs">
            <span className="text-slate-500">
              Bus / Departure
            </span>

            <span className="font-semibold text-slate-800">
              {schedule.bus_number}
              {' · '}
              {schedule.departure_time.slice(0, 5)}
            </span>
          </div>

          <div className="flex justify-between text-xs"><span className="text-slate-500">Travel date</span><span className="font-semibold text-slate-800">{schedule.travel_date}</span></div>

          <div className="flex justify-between text-xs">
            <span className="text-slate-500">
              Route
            </span>

            <span className="font-semibold text-slate-800">
              {schedule.route_from} → {schedule.route_to}
            </span>
          </div>

          <div className="flex justify-between text-xs">
            <span className="text-slate-500">
              Seats Reserved
            </span>

            <span className="font-semibold text-slate-800">
              {booking.seat_count}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}