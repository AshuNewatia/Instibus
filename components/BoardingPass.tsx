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
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/50 p-0 sm:items-center sm:p-4">
      <div className="relative w-full max-w-sm rounded-t-2xl border border-line bg-surface p-6 text-ink sm:rounded-2xl">
        <button
          onClick={onClose}
          aria-label="Close reservation details"
          className="absolute right-4 top-4 inline-flex h-11 w-11 items-center justify-center rounded-[14px] text-muted hover:bg-accent-soft hover:text-ink"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="space-y-2 text-center">
          <CheckCircle2 className="mx-auto h-12 w-12 text-accent" />

          <h3 className="font-heading text-xl font-bold text-ink">
            Reservation created
          </h3>

          <p className="text-sm leading-6 text-muted">
            Payment is pending. Go to My Bookings to pay and download
            your boarding pass.
          </p>
        </div>

        <div className="mt-6 space-y-3 border-t border-dashed border-line pt-4">
          <div className="flex justify-between text-xs">
            <span className="text-muted">
              Booking Ref
            </span>

            <span className="font-mono font-bold tabular-nums text-accent">
              {booking.booking_code}
            </span>
          </div>

          <div className="flex justify-between text-xs">
            <span className="text-muted">
              Passenger
            </span>

            <span className="font-semibold text-ink">
              {booking.passenger_name}
            </span>
          </div>

          <div className="flex justify-between text-xs">
            <span className="text-muted">
              ID / Roll No
            </span>

            <span className="font-semibold text-ink">
              {booking.passenger_id}
            </span>
          </div>

          <div className="flex justify-between text-xs">
            <span className="text-muted">
              Bus / Departure
            </span>

            <span className="font-mono font-semibold tabular-nums text-ink">
              {schedule.bus_number}
              {' · '}
              {schedule.departure_time.slice(0, 5)}
            </span>
          </div>

          <div className="flex justify-between text-xs"><span className="text-muted">Travel date</span><span className="font-mono font-semibold tabular-nums text-ink">{schedule.travel_date}</span></div>

          <div className="flex justify-between text-xs">
            <span className="text-muted">
              Route
            </span>

            <span className="font-semibold text-ink">
              {schedule.route_from} → {schedule.route_to}
            </span>
          </div>

          <div className="flex justify-between text-xs">
            <span className="text-muted">
              Seats Reserved
            </span>

            <span className="font-mono font-semibold tabular-nums text-ink">
              {booking.seat_count}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
