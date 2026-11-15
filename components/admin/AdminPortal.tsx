'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import type { SubmitEvent } from 'react';
import { Bus, Plus, RefreshCw, X } from 'lucide-react';
import { adminSections } from '@/lib/admin/resources';
import { useResource } from '@/lib/useResource';
import type { AdminIdentity, AdminPageData, AdminResource, AdminRow } from '@/types/admin';
import SharedRequestDemand from './SharedRequestDemand';

const sections = Object.keys(adminSections) as AdminResource[];
const statsLabels = { trips: 'Scheduled trips', bookings: 'Reserved seats', pending_requests: 'Pending requests', waiting: 'On the waitlist', recorded_payments: 'Recorded payments (INR)' };
const columnLabels: Record<string, string> = {
  id: 'Log ID', occurred_at: 'Time (IST)', event: 'Event', details: 'Details',
  bus_id: 'Bus ID', bus_no: 'Bus number', d_id: 'Driver ID', d_name: 'Driver', license_no: 'Licence', phone_no: 'Phone',
  route_id: 'Route ID', trip_id: 'Trip ID', user_id: 'Passenger ID', user_name: 'Passenger', booking_id: 'Booking ID',
  payment_id: 'Payment ID', request_id: 'Request ID', waitlist_id: 'Waitlist ID', dept_time: 'Departure', day_of_week: 'Day',
  travel_date: 'Travel date', service_date: 'Service date', available_seats: 'Schedule seats', req_location: 'Pickup', total_req: 'Passengers', date_and_time: 'Requested time',
  queue_no: 'Queue', cancellation_id: 'Cancellation ID', cancelled_at: 'Cancelled at (IST)', amount_paid: 'Paid (INR)', refund_status: 'Refund', waiting_count: 'Waiting passengers', fare: 'Fare (INR)', paid: 'Paid (INR)', amount: 'Amount (INR)', stop_id: 'Stop ID',
};
const display = (value: unknown) => value == null ? '—' : String(value);

async function save(resource: AdminResource, body: Record<string, unknown>): Promise<AdminRow> {
  const response = await fetch('/api/admin/' + resource, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(typeof data.error === 'string' ? data.error : 'Could not save the change.');
  return data as AdminRow;
}

interface EditorProps {
  resource: AdminResource;
  row: AdminRow | null;
  busy: boolean;
  error: string;
  onClose: () => void;
  onSave: (body: Record<string, unknown>) => Promise<void>;
}

function RecordEditor({ resource, row, busy, error, onClose, onSave }: EditorProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const definition = adminSections[resource];
  useEffect(() => {
    const element = dialog.current;
    if (!element?.open) element?.showModal();
    return () => element?.close();
  }, []);
  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    const fields = Object.fromEntries(Object.entries(definition.fields || {}).map(([key, field]) =>
      [key, field.type === 'number' ? Number(values[key]) : values[key]]));
    const expected = row ? Object.fromEntries(Object.entries(definition.fields || {}).map(([key, field]) =>
      [key, field.type === 'number' ? Number(row[key]) : row[key]])) : undefined;
    void onSave({ action: row ? 'update' : 'create', id: row ? Number(row[definition.id]) : undefined, fields, expected });
  }
  return <dialog ref={dialog} onCancel={event => { event.preventDefault(); if (!busy) onClose(); }} aria-labelledby="admin-editor-title"
    className="m-auto max-h-[90vh] w-[min(92vw,520px)] overflow-y-auto rounded-2xl border border-line bg-surface p-6 text-ink backdrop:bg-ink/50">
    <div className="mb-5 flex items-center justify-between gap-4"><h2 id="admin-editor-title" className="text-xl font-extrabold">{row ? 'Edit' : 'Add'} {definition.label.toLowerCase()}</h2>
      <button aria-label="Close editor" disabled={busy} onClick={onClose} className="inline-flex h-11 w-11 items-center justify-center rounded-[14px] text-muted hover:bg-accent-soft"><X size={20} /></button></div>
    {['trips', 'waitlist'].includes(resource) && <p className="mb-4 text-sm leading-6 text-muted">Use the IDs displayed in the other admin sections. Waitlisted passengers join the end of the selected trip’s queue.</p>}
    <form onSubmit={submit} className="space-y-4">
      {Object.entries(definition.fields || {}).map(([key, field]) => <label key={key} className="block text-sm font-semibold text-ink">{field.label}
        {field.type === 'select' ? <select required name={key} defaultValue={row ? String(row[key]) : field.options?.[0]} className="mt-1 block min-h-12 w-full rounded-[14px] border border-line bg-background px-3 py-2.5 text-base text-ink">
          {field.options?.map(option => <option key={option}>{option}</option>)}</select> :
          <input required name={key} type={field.type} min={field.min} max={field.max} maxLength={field.maxLength}
            step={field.step || (field.type === 'time' ? '1' : undefined)} defaultValue={row?.[key] == null ? '' : String(row[key])}
            className="mt-1 block min-h-12 w-full rounded-[14px] border border-line bg-background px-3 py-2.5 text-base text-ink" />}
      </label>)}
      {error && <p role="alert" className="rounded-[14px] border border-danger bg-danger-surface p-3 text-sm text-danger">{error}</p>}
      <div className="flex justify-end gap-3 pt-2"><button type="button" disabled={busy} onClick={onClose} className="min-h-11 rounded-[14px] border border-line bg-surface px-5 py-2 text-sm font-semibold text-ink hover:bg-accent-soft">Cancel</button>
        <button disabled={busy} className="min-h-12 rounded-[14px] bg-accent px-5 py-2 font-bold text-on-accent disabled:opacity-50">{busy ? 'Saving…' : 'Save'}</button></div>
    </form>
  </dialog>;
}

export default function AdminPortal({ admin }: { admin: AdminIdentity }) {
  const [resource, setResource] = useState<AdminResource>('trips');
  const [page, setPage] = useState(1);
  const [revision, refresh] = useState(0);
  const [editor, setEditor] = useState<{ row: AdminRow | null } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [activation, setActivation] = useState({ trip_id: '', bus_id: '', d_id: '', dept_time: '', travel_date: '' });
  const [activationOpen, setActivationOpen] = useState(false);
  const summary = useResource<AdminRow>('/api/admin/summary', revision);
  const result = useResource<AdminPageData>('/api/admin/' + resource + '?page=' + page, revision);
  const definition = adminSections[resource];
  const rows = result.data?.rows || [];
  const columns = rows.length ? Object.keys(rows[0]) : [];
  const hasActions = Boolean(definition.fields) || resource === 'requests';

  async function perform(body: Record<string, unknown>) {
    setBusy(true); setError(''); setMessage('');
    try {
      const result = await save(resource, body);
      setEditor(null);
      setMessage(body.action === 'promote' ? 'Passenger promoted. Booking IB-' + result.booking_id + ' created.' : 'Change saved.');
      refresh(value => value + 1);
      if (['delete', 'remove', 'promote'].includes(String(body.action))) setPage(1);
    } catch (failure) { setError(failure instanceof Error ? failure.message : 'Could not save the change.'); }
    finally { setBusy(false); }
  }
  async function activate(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(''); setMessage('');
    try {
      const response = await fetch('/api/admin/waitlist-activation', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ trip_id: Number(activation.trip_id), bus_id: Number(activation.bus_id), d_id: Number(activation.d_id), dept_time: activation.dept_time, travel_date: activation.travel_date }) });
      const data = await response.json(); if (!response.ok) throw new Error(data.error || 'Activation failed.');
      setMessage(`Bus activated as trip #${data.trip_id}. ${data.assigned} waiting passengers assigned; ${data.available} seats remain.`);
      setActivationOpen(false);
      refresh(value => value + 1);
    } catch (failure) { setError(failure instanceof Error ? failure.message : 'Activation failed.'); }
    finally { setBusy(false); }
  }
  function choose(key: AdminResource) { setActivationOpen(false); setResource(key); setPage(1); setMessage(''); setError(''); }
  function confirm(body: Record<string, unknown>, text: string) { if (window.confirm(text)) void perform(body); }

  return <div className="min-h-screen bg-background text-ink">
    <header className="sticky top-0 z-30 border-b border-line bg-surface"><div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
      <Link href="/admin" className="flex items-center gap-3 font-heading font-bold"><span className="rounded-[14px] bg-accent p-2 text-on-accent"><Bus size={22} /></span> INSTIBUS ADMIN</Link>
      <div className="flex items-center gap-3 text-sm"><span className="text-muted">{admin.user_name}</span><Link href="/" className="inline-flex min-h-11 items-center rounded-[14px] border border-line px-4 py-2 font-semibold text-ink hover:bg-accent-soft">Passenger site</Link></div>
    </div></header>
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <p className="text-xs font-bold uppercase tracking-[0.18em] text-accent">Campus operations</p><h1 className="mt-2 font-heading text-3xl font-bold">Admin portal</h1>
      <p className="mt-2 text-base text-muted">Manage shuttle service and review passenger activity.</p>
      {summary.error && <p role="alert" className="mt-4 rounded-[14px] border border-danger bg-danger-surface p-3 text-sm text-danger">{summary.error}</p>}
      <div className="my-7 grid grid-cols-2 gap-3 lg:grid-cols-5">{Object.entries(statsLabels).map(([key, label]) => <div key={key} className="rounded-2xl border border-line bg-surface p-4">
        <p className="text-xs font-semibold text-muted">{label}</p><p className="mt-2 font-mono text-2xl font-bold tabular-nums text-ink">{display(summary.data?.[key])}</p></div>)}</div>
      <nav aria-label="Admin sections" className="mb-5 flex gap-2 overflow-x-auto border-b border-line pb-2">{sections.map(key => <button key={key} disabled={busy} aria-pressed={key === resource} onClick={() => choose(key)}
        className={'min-h-11 shrink-0 rounded-[14px] border px-4 py-2 text-sm font-bold ' + (key === resource ? 'border-accent bg-accent text-on-accent' : 'border-line bg-surface text-ink hover:bg-accent-soft')}>{adminSections[key].label}</button>)}</nav>
      {resource === 'requests' && (
  <SharedRequestDemand revision={revision} />
)}
      <section className="rounded-2xl border border-line bg-surface p-4 md:p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-xl font-extrabold">{definition.label}</h2>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-muted">{resource === 'transactionLogs' ? 'Booking, payment, cancellation and refund events, newest first. Expand Details to see the full record. Use Refresh to load new events.' : resource === 'requests' ? 'Shared requests (top): approving creates a bookable trip. The table below is the older per-trip request list: approval there only records a decision.' : resource === 'waitlist' ? 'See the waiting count for each trip. Activate another bus from the Schedules section; seats are assigned in queue order.' : definition.fields ? 'Create, edit or delete service records. Records in use cannot be deleted.' : resource === 'cancellations' ? 'Cancelled bookings. “pending” means the passenger had paid; no refund has been issued by the app.' : 'Read-only records. No charges or refunds can be initiated here.'}</p></div>
          <div className="flex gap-2"><button aria-label="Refresh records" disabled={busy} onClick={() => refresh(value => value + 1)} className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-[14px] border border-line bg-surface text-muted hover:bg-accent-soft"><RefreshCw size={18} /></button>
            {definition.fields && resource !== 'waitlist' && <button disabled={busy} onClick={() => { setEditor({ row: null }); setError(''); }} className="flex min-h-11 items-center gap-2 rounded-[14px] bg-accent px-4 text-sm font-bold text-on-accent"><Plus size={16} /> Add</button>}</div>
        </div>
        {resource === 'trips' && activationOpen && (
  <form
    onSubmit={activate}
    className="mb-6 overflow-hidden rounded-2xl border border-line bg-surface"
  >
    <div className="border-b border-line bg-accent-soft px-5 py-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-accent">
            Additional service
          </p>

          <h3 className="mt-1 font-heading text-lg font-bold text-ink">
            Activate an additional bus
          </h3>

          <p className="mt-1 text-base text-muted">
            Passengers on the waitlist will be assigned seats in queue order.
          </p>
        </div>

        <span className="rounded-lg border border-line bg-surface px-3 py-1.5 text-xs font-bold text-ink">
          Original trip #{activation.trip_id}
        </span>
      </div>
    </div>

    <div className="p-5">
      <div className="mb-5 rounded-[14px] border border-warn bg-warn-surface p-4">
        <p className="text-sm font-bold text-warn">
          Before activating
        </p>

        <p className="mt-1 text-sm leading-6 text-warn">
          Enter an existing bus and driver. Check their availability
          before activating. The new trip keeps the original route
          and day.
        </p>
      </div>

      <label className="mb-4 block text-sm font-semibold text-ink">Travel date
        <input required type="date" value={activation.travel_date} onChange={event => setActivation(current => ({...current, travel_date: event.target.value}))} className="mt-1 block min-h-12 w-full rounded-[14px] border border-line bg-background px-3 py-2 text-base text-ink" />
      </label>
      <div className="grid gap-4 sm:grid-cols-3">
        <label className="block">
          <span className="text-sm font-semibold text-ink">
            Bus ID
          </span>

          <input
            required
            type="number"
            min="1"
            value={activation.bus_id}
            onChange={(event) =>
              setActivation((current) => ({
                ...current,
                bus_id: event.target.value,
              }))
            }
            placeholder="For example: 102"
            className="mt-1.5 block min-h-12 w-full rounded-[14px] border border-line bg-background px-3 py-2.5 text-base text-ink outline-none transition focus:border-accent focus:ring-2 focus:ring-accent-soft"
          />
        </label>

        <label className="block">
          <span className="text-sm font-semibold text-ink">
            Driver ID
          </span>

          <input
            required
            type="number"
            min="1"
            value={activation.d_id}
            onChange={(event) =>
              setActivation((current) => ({
                ...current,
                d_id: event.target.value,
              }))
            }
            placeholder="For example: 101"
            className="mt-1.5 block min-h-12 w-full rounded-[14px] border border-line bg-background px-3 py-2.5 text-base text-ink outline-none transition focus:border-accent focus:ring-2 focus:ring-accent-soft"
          />
        </label>

        <label className="block">
          <span className="text-sm font-semibold text-ink">
            Departure time
          </span>

          <input
            required
            type="time"
            value={activation.dept_time}
            onChange={(event) =>
              setActivation((current) => ({
                ...current,
                dept_time: event.target.value,
              }))
            }
            className="mt-1.5 block min-h-12 w-full rounded-[14px] border border-line bg-background px-3 py-2.5 text-base text-ink outline-none transition focus:border-accent focus:ring-2 focus:ring-accent-soft"
          />
        </label>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={busy}
          className="min-h-12 rounded-[14px] bg-accent px-5 py-2.5 text-sm font-bold text-on-accent disabled:opacity-50"
        >
          {busy ? 'Activating…' : 'Activate bus and assign seats'}
        </button>

        <button
          type="button"
          disabled={busy}
          onClick={() => setActivationOpen(false)}
          className="min-h-11 rounded-[14px] border border-line bg-surface px-5 py-2.5 text-sm font-bold text-ink transition hover:bg-accent-soft"
        >
          Cancel
        </button>
      </div>
    </div>
  </form>
)}
        {message && <p role="status" className="mb-4 rounded-[14px] border border-accent bg-accent-soft p-3 text-sm text-ink">{message}</p>}
        {!editor && error && <p role="alert" className="mb-4 rounded-[14px] border border-danger bg-danger-surface p-3 text-sm text-danger">{error}</p>}
        {result.loading && <p className="py-10 text-center text-base text-muted">Loading records…</p>}
        {result.error && <p role="alert" className="rounded-[14px] bg-danger-surface px-4 py-3 text-sm text-danger">{result.error} <Link href="/login" className="underline">Sign in</Link></p>}
        {result.data && <><div className="max-h-[70vh] overflow-auto rounded-[14px] border border-line"><table className="w-full min-w-max text-left text-sm"><thead className="sticky top-0 z-10 bg-surface text-muted"><tr>
          {columns.map(column => <th key={column} className="whitespace-nowrap border-b border-line px-3 py-2 text-xs font-bold uppercase tracking-wide">{columnLabels[column] || column.replaceAll('_', ' ')}</th>)}{hasActions && <th className="sticky right-0 border-b border-line bg-surface px-3 py-2 text-xs font-bold uppercase tracking-wide">Actions</th>}
        </tr></thead><tbody>{rows.map((row, index) => <tr key={resource === 'stopOrder' ? String(row.route_id) + ':' + row.sequence_no : String(row[definition.id] ?? index)} className="border-t border-line transition-colors hover:bg-accent-soft/50">
          {columns.map(column => <td key={column} className="whitespace-nowrap px-3 py-2">{resource === 'transactionLogs' && column === 'details' ?
            <details><summary className="cursor-pointer font-semibold text-accent">View details</summary>
              <pre className="mt-2 max-h-64 min-w-64 max-w-md overflow-auto whitespace-pre-wrap break-words rounded-[14px] border border-line bg-background p-3 text-xs text-ink">{JSON.stringify(row[column], null, 2)}</pre>
            </details> : resource === 'transactionLogs' && column === 'occurred_at' && row[column] ?
              new Date(String(row[column])).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }) : column === 'status' ? <span className="inline-flex rounded-lg border border-line bg-background px-2.5 py-1 text-xs font-bold text-ink">{display(row[column])}</span> : display(row[column])}</td>)}
          {hasActions && <td className="sticky right-0 whitespace-nowrap border-l border-line bg-surface px-3 py-2"><div className="flex gap-2">
            {resource === 'trips' && <button disabled={busy} className="min-h-9 rounded-lg px-3 text-xs font-bold text-accent hover:bg-accent-soft" onClick={() => { setActivation({ trip_id: String(row.trip_id), bus_id: '', d_id: '', dept_time: String(row.dept_time || '').slice(0,5), travel_date: '' }); setError(''); setMessage(''); setActivationOpen(true); }}>Activate additional bus</button>}
            {resource === 'requests' ? row.status === 'Pending' ? <>
              <button disabled={busy} className="min-h-9 rounded-lg bg-accent px-3 text-xs font-bold text-on-accent" onClick={() => confirm({ action: 'approve', id: row.request_id }, 'Approve this request? This will not create a new trip automatically.')}>Approve</button>
              <button disabled={busy} className="min-h-9 rounded-lg border border-danger px-3 text-xs font-bold text-danger hover:bg-danger-surface" onClick={() => confirm({ action: 'reject', id: row.request_id }, 'Reject this request?')}>Reject</button>
            </> : <span className="text-xs text-muted">Reviewed</span> : resource === 'waitlist' ? <>
              <button disabled={busy} className="min-h-9 rounded-lg bg-accent px-3 text-xs font-bold text-on-accent" onClick={() => confirm({ action: 'promote', id: row.waitlist_id }, 'Promote this passenger and create one reservation?')}>Promote</button>
              <button disabled={busy} className="min-h-9 rounded-lg border border-danger px-3 text-xs font-bold text-danger hover:bg-danger-surface" onClick={() => confirm({ action: 'remove', id: row.waitlist_id }, 'Remove this passenger from the queue?')}>Remove</button>
            </> : <>
              <button disabled={busy} className="min-h-9 rounded-lg px-3 text-xs font-bold text-accent hover:bg-accent-soft" onClick={() => { setEditor({ row }); setError(''); }}>Edit</button>
              <button disabled={busy} className="min-h-9 rounded-lg px-3 text-xs font-bold text-danger hover:bg-danger-surface" onClick={() => confirm({ action: 'delete', id: row[definition.id] }, 'Delete this record? Records in use cannot be deleted.')}>Delete</button>
            </>}
          </div></td>}
        </tr>)}</tbody></table></div>
          {!rows.length && <p className="py-10 text-center text-sm text-muted">No records to show.</p>}
          <div className="mt-5 flex items-center justify-end gap-3 text-sm"><button disabled={page === 1 || busy} className="min-h-11 rounded-[14px] border border-line px-4 text-ink disabled:opacity-40" onClick={() => setPage(value => value - 1)}>Previous</button>
            <span className="font-mono tabular-nums text-muted">Page {page}</span><button disabled={!result.data.hasMore || busy} className="min-h-11 rounded-[14px] border border-line px-4 text-ink disabled:opacity-40" onClick={() => setPage(value => value + 1)}>Next</button></div>
        </>}
      </section>
      <p className="mt-5 text-sm text-muted">Changes are recorded in the admin audit log. Payments shown are database records; this panel does not process money.</p>
    </main>
    {editor && <RecordEditor key={resource + ':' + String(editor.row?.[definition.id] ?? 'new')} resource={resource} row={editor.row} busy={busy} error={error} onClose={() => setEditor(null)} onSave={perform} />}
  </div>;
}
