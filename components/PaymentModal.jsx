'use client';
import { useState } from 'react';
import { X, ShieldCheck } from 'lucide-react';

export default function PaymentModal({ bus, onClose, onSuccess }) {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    studentId: '',
    seatCount: 1,
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');

    try {
      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          schedule_id: bus.id,
          passenger_name: formData.name,
          passenger_email: formData.email,
          passenger_id: formData.studentId,
          seat_count: formData.seatCount,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to complete booking');

      onSuccess(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const total = Number(bus.fare) * formData.seatCount;

  return (
    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl relative animate-in fade-in zoom-in-95 duration-150">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"
        >
          <X className="w-5 h-5" />
        </button>

        <h3 className="text-lg font-bold text-slate-900 mb-1">Confirm Passenger Details</h3>
        <p className="text-xs text-slate-500 mb-4">
          {bus.bus_number} &bull; {bus.route_from} → {bus.route_to}
        </p>

        {error && (
          <div className="mb-4 text-sm text-red-600 bg-red-50 p-2.5 rounded-lg border border-red-200">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="text-xs font-semibold text-slate-700">Passenger Full Name</label>
            <input
              required
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="mt-1 w-full border rounded-lg p-2 text-sm outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700">Institute Email</label>
            <input
              required
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              className="mt-1 w-full border rounded-lg p-2 text-sm outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700">Institute Roll / ID No.</label>
            <input
              required
              type="text"
              value={formData.studentId}
              onChange={(e) => setFormData({ ...formData, studentId: e.target.value })}
              className="mt-1 w-full border rounded-lg p-2 text-sm outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700">Number of Seats</label>
            <input
              type="number"
              min="1"
              max={Math.min(5, bus.available_seats)}
              value={formData.seatCount}
              onChange={(e) => setFormData({ ...formData, seatCount: parseInt(e.target.value) || 1 })}
              className="mt-1 w-full border rounded-lg p-2 text-sm outline-none focus:border-blue-500"
            />
          </div>

          <div className="bg-slate-50 p-3 rounded-lg flex justify-between items-center text-sm font-semibold text-slate-800">
            <span>Total Payable:</span>
            <span className="text-base text-blue-600">₹{total.toFixed(2)}</span>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-blue-600 text-white py-2.5 rounded-lg font-semibold text-sm hover:bg-blue-700 transition flex justify-center items-center space-x-1"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>{submitting ? 'Processing Ticket...' : 'Pay & Confirm Booking'}</span>
          </button>
        </form>
      </div>
    </div>
  );
}