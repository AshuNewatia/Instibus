'use client';
import { useState } from 'react';
import { useResource } from '../lib/useResource';

export default function RequestBus({ schedules, user, schedulesError }) {
  const [revision, setRevision] = useState(0);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const history = useResource('/api/requests', revision);
  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = Object.fromEntries(new FormData(form));
    setBusy(true);
    setMessage('');
    try {
      const response = await fetch('/api/requests', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...fields, trip_id: Number(fields.trip_id), total_req: Number(fields.total_req) }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      setMessage('Request #' + data.request_id + ' submitted for review.');
      form.reset();
      setRevision(n => n + 1);
    } catch (error) { setMessage(error.message); }
    finally { setBusy(false); }
  }
  const field = 'mt-1 block w-full rounded-lg border border-slate-300 bg-white p-2';
  return <section className="mx-auto max-w-3xl p-6 md:py-10">
    <h1 className="text-3xl font-black">Trip requests</h1>
    <p className="mt-1 text-slate-600">Request another departure or pickup for a scheduled trip.</p>
    <form onSubmit={submit} className="my-5 grid gap-3 rounded-2xl border border-yellow-200 bg-white p-5">
      <label>Related trip<select required name="trip_id" defaultValue="" className={field}>
        <option value="">Choose a trip</option>{schedules.map(s => <option value={s.id} key={s.id}>{s.day_of_week} {s.departure_time.slice(0,5)} · {s.route_from} → {s.route_to}</option>)}
      </select></label>
      <label>Requested pickup location<input name="req_location" required maxLength={100} className={field} /></label>
      <label>Preferred date and time<input type="datetime-local" name="date_and_time" required className={field} /></label>
      <label>Number of passengers<input type="number" min="1" step="1" defaultValue="1" name="total_req" required className={field} /></label>
      {schedulesError && <p role="alert">{schedulesError}</p>}
      <button disabled={busy || !user || !schedules.length} className="rounded-lg bg-yellow-400 py-2 font-semibold disabled:opacity-40">{busy ? 'Submitting…' : 'Submit request'}</button>
      {message && <p role="status">{message}</p>}
    </form>
    <h2 className="text-xl font-bold">My requests</h2>
    {history.loading && <p>Loading requests…</p>}
    {history.error && <p role="alert">{history.error}</p>}
    {history.data?.length === 0 && <p className="mt-2">No requests for this passenger yet.</p>}
    {history.data?.map(r => <article key={r.request_id} className="mt-3 rounded-xl border bg-white p-4">
      <strong>{r.req_location} · {r.status}</strong><p>Trip {r.trip_id} · {r.requested_time} · {r.total_req} passengers</p>
    </article>)}
  </section>;
}
