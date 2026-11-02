'use client';
import { Search, MapPin } from 'lucide-react';

export default function Hero({ searchFrom, setSearchFrom, searchTo, setSearchTo, onSearch }) {
  const handleSubmit = (e) => {
    e.preventDefault();
    onSearch();
  };

  return (
    <section className="border-b border-yellow-100 bg-gradient-to-br from-yellow-100 via-yellow-50 to-white px-4 py-10 md:py-12">
      <div className="mx-auto max-w-5xl text-center">
        <div className="mx-auto mb-4 inline-flex rounded-full bg-yellow-400 px-3 py-1 text-xs font-black uppercase tracking-wider text-slate-950">
          Monday — Saturday service
        </div>
        <h1 className="text-3xl font-black tracking-tight text-slate-950 md:text-5xl">
          Your campus, on schedule.
        </h1>
        <p className="mx-auto mt-3 max-w-2xl text-sm leading-6 text-slate-600 md:text-base">
          Browse the weekly timetable, find your route, and reserve a seat in a few clicks.
        </p>

        <form onSubmit={handleSubmit} className="mx-auto mt-7 flex max-w-3xl flex-col gap-2 rounded-2xl border border-yellow-200 bg-white p-2.5 shadow-sm sm:flex-row">
          <div className="flex flex-1 items-center rounded-xl border border-slate-200 px-3 focus-within:border-yellow-400 focus-within:ring-2 focus-within:ring-yellow-100">
            <MapPin className="mr-2 h-4 w-4 shrink-0 text-yellow-600" />
            <input
              type="text"
              placeholder="From (e.g. Campus North Gate)"
              value={searchFrom}
              onChange={(e) => setSearchFrom(e.target.value)}
              className="w-full bg-transparent py-2.5 text-sm outline-none"
            />
          </div>
          <div className="flex flex-1 items-center rounded-xl border border-slate-200 px-3 focus-within:border-yellow-400 focus-within:ring-2 focus-within:ring-yellow-100">
            <MapPin className="mr-2 h-4 w-4 shrink-0 text-yellow-600" />
            <input
              type="text"
              placeholder="To (e.g. City Center Hub)"
              value={searchTo}
              onChange={(e) => setSearchTo(e.target.value)}
              className="w-full bg-transparent py-2.5 text-sm outline-none"
            />
          </div>
          <button
            type="submit"
            className="flex items-center justify-center gap-2 rounded-xl bg-slate-950 px-5 py-2.5 text-sm font-bold text-yellow-300 transition hover:bg-slate-800"
          >
            <Search className="h-4 w-4" />
            <span>Search</span>
          </button>
        </form>
      </div>
    </section>
  );
}
