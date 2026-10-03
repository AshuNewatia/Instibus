'use client';
import { useState } from 'react';
import { MapPin, CalendarClock, Send, Users } from 'lucide-react';

export default function RequestBus({ user }) {
  const [formData, setFormData] = useState({
    req_location: '',
    date_and_time: '',
    total_req: 1, 
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    alert(`Request submitted for ${formData.req_location}. If enough students request this, a new Trip Schedule will be created.`);
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <div className="bg-white p-6 rounded-2xl border shadow-sm">
        <h2 className="text-xl font-bold text-slate-900 mb-2">Crowdsource a New Trip</h2>
        <p className="text-sm text-slate-500 mb-6">
          Need a bus at a custom time or location? Submit a request. The admin reviews requests with high demand to assign a Bus.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Requested Location / Route</label>
            <div className="relative">
              <MapPin className="absolute left-3 top-2.5 w-5 h-5 text-slate-400" />
              <input 
                type="text" 
                required
                className="w-full pl-10 pr-4 py-2.5 text-sm border rounded-xl outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 transition"
                placeholder="e.g. Railway Station to Main Campus"
                onChange={(e) => setFormData({...formData, req_location: e.target.value})}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Preferred Date & Time</label>
            <div className="relative">
              <CalendarClock className="absolute left-3 top-2.5 w-5 h-5 text-slate-400" />
              <input 
                type="datetime-local" 
                required
                className="w-full pl-10 pr-4 py-2.5 text-sm border rounded-xl outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 transition text-slate-700"
                onChange={(e) => setFormData({...formData, date_and_time: e.target.value})}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Headcount (Total Requiring Seats)</label>
            <div className="relative">
              <Users className="absolute left-3 top-2.5 w-5 h-5 text-slate-400" />
              <input 
                type="number" 
                min="1"
                required
                className="w-full pl-10 pr-4 py-2.5 text-sm border rounded-xl outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 transition"
                value={formData.total_req}
                onChange={(e) => setFormData({...formData, total_req: parseInt(e.target.value)})}
              />
            </div>
          </div>

          <button 
            type="submit"
            className="w-full mt-4 bg-brand-600 text-white py-2.5 rounded-xl text-sm font-semibold flex items-center justify-center space-x-2 hover:bg-brand-700 transition"
          >
            <Send className="w-4 h-4" />
            <span>Submit Request</span>
          </button>
        </form>
      </div>
    </div>
  );
}