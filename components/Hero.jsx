'use client';
import { Search, MapPin } from 'lucide-react';

export default function Hero({ searchFrom, setSearchFrom, searchTo, setSearchTo, onSearch }) {
  const handleSubmit = (e) => {
    e.preventDefault();
    onSearch();
  };

  return (
    <section className="bg-gradient-to-b from-brand-50 to-white py-12 px-4 border-b">
      <div className="max-w-4xl mx-auto text-center space-y-4">
        <h1 className="text-3xl md:text-5xl font-extrabold text-slate-900 tracking-tight">
          Campus Transit System
        </h1>
        <p className="text-slate-600 max-w-xl mx-auto">
          Fast, real-time institute shuttle schedule tracking and instant ticket booking.
        </p>

        <form onSubmit={handleSubmit} className="mt-8 bg-white p-3 rounded-2xl shadow-sm border max-w-2xl mx-auto flex flex-col sm:flex-row gap-2">
          <div className="flex-1 flex items-center px-3 border rounded-xl">
            <MapPin className="w-4 h-4 text-slate-400 mr-2 shrink-0" />
            <input
              type="text"
              placeholder="From (e.g. Campus North Gate)"
              value={searchFrom}
              onChange={(e) => setSearchFrom(e.target.value)}
              className="w-full py-2 text-sm outline-none bg-transparent"
            />
          </div>
          <div className="flex-1 flex items-center px-3 border rounded-xl">
            <MapPin className="w-4 h-4 text-slate-400 mr-2 shrink-0" />
            <input
              type="text"
              placeholder="To (e.g. City Center Hub)"
              value={searchTo}
              onChange={(e) => setSearchTo(e.target.value)}
              className="w-full py-2 text-sm outline-none bg-transparent"
            />
          </div>
          <button
            type="submit"
            className="bg-brand-600 text-white px-5 py-2.5 rounded-xl font-medium text-sm flex items-center justify-center space-x-2 hover:bg-brand-700 transition"
          >
            <Search className="w-4 h-4" />
            <span>Search</span>
          </button>
        </form>
      </div>
    </section>
  );
}