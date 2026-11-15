'use client';

import { createContext, useContext, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

interface Announcement {
  trip_id: number; travel_date: string; seats: number; version: string;
  departure_time: string; departure_at: string; origin: string; destination: string; bus_no: string;
}
const Context = createContext<{ rows: Announcement[]; error: string; loading: boolean }>({ rows: [], error: '', loading: true });
const key = (row: Announcement) => `${row.trip_id}:${row.travel_date}`;
const message = (row: Announcement) => `${row.seats} reopened seat${row.seats === 1 ? '' : 's'}: ${row.origin} → ${row.destination}`;

export function AnnouncementProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [rows, setRows] = useState<Announcement[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [notices, setNotices] = useState<(Announcement & { expires: number })[]>([]);
  const seen = useRef(new Map<string, string>());
  const enabled = pathname !== '/login';

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    let inFlight = false;
    const controller = new AbortController();
    async function load() {
      if (inFlight) return;
      inFlight = true;
      try {
        const response = await fetch('/api/announcements', { cache: 'no-store', signal: controller.signal });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Could not load announcements.');
        if (!active) return;
        const fresh = (data as Announcement[]).filter(row => Date.parse(row.departure_at) > Date.now());
        const changed = fresh.filter(row => seen.current.get(key(row)) !== `${row.version}:${row.seats}`);
        for (const row of fresh) seen.current.set(key(row), `${row.version}:${row.seats}`);
        // Drop versions of announcements that ended, so a later cancellation can notify again.
        for (const id of seen.current.keys()) if (!fresh.some(row => key(row) === id)) seen.current.delete(id);
        setRows(fresh);
        setError('');
        setNotices(previous => [
          ...previous.filter(row => row.expires > Date.now() && fresh.some(item => key(item) === key(row)) && !changed.some(item => key(item) === key(row))),
          ...changed.map(row => ({ ...row, expires: Date.now() + 6000 })),
        ]);
      } catch (e) {
        if (active) setError(e instanceof Error ? e.message : 'Could not load announcements.');
      } finally { inFlight = false; if (active) setLoading(false); }
    }
    void load();
    const poll = window.setInterval(load, 4000);
    const onChange = () => { void load(); };
    window.addEventListener('instibus:seats-changed', onChange);
    const expire = window.setInterval(() => {
      setRows(previous => previous.filter(row => Date.parse(row.departure_at) > Date.now()));
      setNotices(previous => previous.filter(row => row.expires > Date.now() && Date.parse(row.departure_at) > Date.now()));
    }, 1000);
    return () => { active = false; controller.abort(); clearInterval(poll); clearInterval(expire); window.removeEventListener('instibus:seats-changed', onChange); };
  }, [enabled]);

  return <Context.Provider value={{ rows, error, loading }}>
    {children}
    {enabled && <div aria-live="polite" aria-atomic="true" className="fixed bottom-5 right-4 z-[100] flex max-h-[45vh] w-[calc(100%-2rem)] max-w-sm flex-col gap-2 overflow-y-auto">
      {notices.map(row => <div key={key(row)} role="status" className="rounded-2xl border border-line bg-surface p-4 text-sm text-ink">
        <div className="flex items-start justify-between gap-3"><strong>{message(row)}</strong>
          <button aria-label="Dismiss announcement" onClick={() => setNotices(previous => previous.filter(item => key(item) !== key(row)))}>✕</button></div>
        <p className="mt-1 font-mono text-sm tabular-nums text-muted">{row.travel_date} · {row.departure_time.slice(0, 5)} · Bus {row.bus_no}</p>
        <Link className="mt-2 inline-block text-accent underline" href="/announcements">View announcements</Link>
      </div>)}
    </div>}
  </Context.Provider>;
}

export default function Announcements() {
  const { rows, error, loading } = useContext(Context);
  return <section className="min-h-[75vh] bg-background px-4 py-10 text-ink sm:px-6">
    <div className="mx-auto max-w-6xl">
      <h1 className="text-3xl font-black">Announcements</h1>
      <p className="mt-3 text-base text-muted">Cancelled seats available to book. Counts update automatically until seats fill or the bus departs.</p>
      {loading && <p className="mt-6" role="status">Loading announcements…</p>}
      {error && <p className="mt-6 rounded-[14px] bg-danger-surface p-4 text-danger" role="alert">{error} Retrying automatically.</p>}
      {!loading && !error && !rows.length && <p className="mt-8 rounded-2xl border border-dashed border-line bg-surface p-6 text-muted">No reopened seats to announce right now.</p>}
      <div className="mt-8 grid gap-4 md:grid-cols-2">{rows.map(row => <article key={key(row)} className="rounded-2xl border border-line bg-surface p-6">
        <p className="text-lg font-bold text-ink">{message(row)}</p>
        <p className="mt-3 font-mono text-sm tabular-nums text-muted">{row.travel_date} · {row.departure_time.slice(0, 5)} IST · Bus {row.bus_no}</p>
        <Link href={`/?trip=${row.trip_id}&date=${row.travel_date}`} className="mt-5 inline-flex min-h-11 items-center rounded-[14px] bg-accent px-5 text-sm font-bold text-on-accent">Book a seat</Link>
      </article>)}</div>
    </div>
  </section>;
}
