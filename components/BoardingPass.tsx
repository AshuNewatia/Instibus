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
    <div role="dialog" aria-modal="true" aria-label="Reservation details" className="fixed inset-0 z-50 flex items-center justify-center bg-overlay p-4">
      <div className="confirmation-panel relative w-full max-w-sm rounded-panel border bg-surface p-6">
        <button
          onClick={onClose}
          aria-label="Close reservation details"
          className="confirmation-close absolute right-4 top-4 text-muted hover:text-ink"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="space-y-2 text-center">
          <CheckCircle2 className="mx-auto h-12 w-12 text-success" />

          <h3 className="text-xl  text-ink">
            Reservation created
          </h3>

          <p className="text-base text-muted">
            Payment is pending. Go to My Bookings to pay and download
            your boarding pass.
          </p>
        </div>

        <div className="mt-6 space-y-3 border-t border-dashed border-line pt-4">
          <div className="confirmation-detail">
            <span className="text-muted">
              Booking Ref
            </span>

            <span className="font-mono font-medium text-accent">
              {booking.booking_code}
            </span>
          </div>

          <div className="confirmation-detail">
            <span className="text-muted">
              Passenger
            </span>

            <span className="font-medium text-ink">
              {booking.passenger_name}
            </span>
          </div>

          <div className="confirmation-detail">
            <span className="text-muted">
              ID / Roll No
            </span>

            <span className="font-medium text-ink">
              {booking.passenger_id}
            </span>
          </div>

          <div className="confirmation-detail">
            <span className="text-muted">
              Bus / Departure
            </span>

            <span className="font-medium text-ink">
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

            <span className="font-medium text-ink">
              {schedule.route_from} → {schedule.route_to}
            </span>
          </div>

          <div className="confirmation-detail">
            <span className="text-muted">
              Seats Reserved
            </span>

            <span className="font-medium text-ink">
              {booking.seat_count}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}