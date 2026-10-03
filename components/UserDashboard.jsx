'use client';
import { useState } from 'react';
import { CalendarX, RefreshCw, CheckCircle, Clock } from 'lucide-react';

export default function UserDashboard({ user }) {
  const [bookings, setBookings] = useState([
    {
      booking_id: 'BK-9821',
      status: 'CONFIRMED',
      trip: { route: 'Campus North Gate → City Center Hub', dept_time: '17:30' },
      booked_at: '2026-10-02 10:00',
      fare: 20.00
    }
  ]);

  const handleCancel = async (bookingId) => {
    alert(`Cancellation requested for ${bookingId}. Refund will be processed.`);
  };

  const handleReschedule = async (bookingId) => {
    alert(`Opening schedule selector to move ${bookingId} to a new Trip_id.`);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <h2 className="text-xl font-bold text-slate-800 mb-6">My Bookings</h2>
      
      <div className="space-y-4">
        {bookings.map((bk) => (
          <div key={bk.booking_id} className="bg-white border rounded-xl p-5 shadow-sm hover:shadow transition flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div className="space-y-2">
              <div className="flex items-center space-x-2">
                <span className="bg-brand-100 text-brand-700 text-xs font-semibold px-2 py-0.5 rounded">
                  {bk.booking_id}
                </span>
                <span className="flex items-center text-xs font-medium text-emerald-600">
                  <CheckCircle className="w-3.5 h-3.5 mr-1" /> {bk.status}
                </span>
              </div>
              <h3 className="font-semibold text-slate-800 text-lg">{bk.trip.route}</h3>
              <div className="flex items-center space-x-4 text-xs text-slate-500">
                <span className="flex items-center">
                  <Clock className="w-3.5 h-3.5 mr-1" />
                  Departure: {bk.trip.dept_time}
                </span>
                <span>₹{bk.fare.toFixed(2)}</span>
              </div>
            </div>

            <div className="flex space-x-3 w-full md:w-auto border-t md:border-0 pt-3 md:pt-0">
              <button 
                onClick={() => handleReschedule(bk.booking_id)}
                className="flex-1 md:flex-none flex items-center justify-center space-x-1 px-4 py-2 border rounded-lg text-slate-600 hover:border-brand-500 hover:text-brand-600 transition text-sm font-semibold"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Reschedule</span>
              </button>
              <button 
                onClick={() => handleCancel(bk.booking_id)}
                className="flex-1 md:flex-none flex items-center justify-center space-x-1 px-4 py-2 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition text-sm font-semibold"
              >
                <CalendarX className="w-4 h-4" />
                <span>Cancel</span>
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}