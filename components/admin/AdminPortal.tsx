'use client';
import ErrorNotice from '@/components/ErrorNotice';


import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import type { SubmitEvent } from 'react';
import { Bus, Plus, RefreshCw, X } from 'lucide-react';
import { adminSections } from '@/lib/admin/resources';
import { useResource } from '@/lib/useResource';
import type { AdminIdentity, AdminPageData, AdminResource, AdminRow } from '@/types/admin';
import SharedRequestDemand from './SharedRequestDemand';
import ThemeToggle from '../ThemeToggle';
import StatusBadge from '../StatusBadge';
import LoadingState from '../LoadingState';

const sections = Object.keys(adminSections) as AdminResource[];
const statsLabels = { trips: 'Scheduled trips', bookings: 'Reserved seats', pending_requests: 'Pending requests', waiting: 'On the waitlist', recorded_payments: 'Recorded payments (INR)' };
const columnLabels: Record<string, string> = {
  bus_id: 'Bus ID', bus_no: 'Bus number', d_id: 'Driver ID', d_name: 'Driver', license_no: 'Licence', phone_no: 'Phone',
  route_id: 'Route ID', trip_id: 'Trip ID', user_id: 'Passenger ID', user_name: 'Passenger', booking_id: 'Booking ID',
  payment_id: 'Payment ID', request_id: 'Request ID', waitlist_id: 'Waitlist ID', dept_time: 'Departure', day_of_week: 'Day',
  travel_date: 'Travel date', service_date: 'Service date', available_seats: 'Schedule seats', req_location: 'Pickup', total_req: 'Passengers', date_and_time: 'Requested time',
  queue_no: 'Queue', waiting_count: 'Waiting passengers', fare: 'Fare (INR)', paid: 'Paid (INR)', amount: 'Amount (INR)', stop_id: 'Stop ID',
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
    className="admin-editor m-auto overflow-y-auto rounded-panel border border-line p-6 backdrop:bg-overlay">
    <div className="mb-5 flex items-center justify-between gap-4"><h2 id="admin-editor-title" className="text-xl ">{row ? 'Edit' : 'Add'} {definition.label.toLowerCase()}</h2>
      <button aria-label="Close editor" disabled={busy} onClick={onClose}><X size={20} /></button></div>
    {['trips', 'waitlist'].includes(resource) && <p className="mb-4 text-sm text-muted">Use the IDs displayed in the other admin sections. Waitlisted passengers join the end of the selected trip’s queue.</p>}
    <form onSubmit={submit} className="space-y-4">
      {Object.entries(definition.fields || {}).map(([key, field]) => <label key={key} className="block text-base font-medium">{field.label}
        {field.type === 'select' ? <select required name={key} defaultValue={row ? String(row[key]) : field.options?.[0]} className="mt-1 block w-full rounded-control border border-line-strong bg-surface p-2.5">
          {field.options?.map(option => <option key={option}>{option}</option>)}</select> :
          <input required name={key} type={field.type} min={field.min} max={field.max} maxLength={field.maxLength}
            step={field.step || (field.type === 'time' ? '1' : undefined)} defaultValue={row?.[key] == null ? '' : String(row[key])}
            className="mt-1 block w-full rounded-control border border-line-strong p-2.5" />}
      </label>)}
      {error && <ErrorNotice className="rounded-control p-3 text-base">{error}</ErrorNotice>}
      <div className="flex justify-end gap-3 pt-2"><button type="button" disabled={busy} onClick={onClose} className="rounded-control border px-4 py-2">Cancel</button>
        <button disabled={busy} className="button-primary">{busy ? 'Saving…' : 'Save'}</button></div>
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

  return <div className="admin-portal min-h-screen bg-canvas text-ink">
    <header className="border-b border-line bg-surface text-ink"><div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-5">
      <Link href="/admin" className="flex items-center gap-3 font-medium"><span className="rounded-control bg-signal p-2 text-signal-ink"><Bus size={22} /></span> INSTIBUS ADMIN</Link>
      <div className="flex items-center gap-3 text-base"><ThemeToggle /><span className="text-muted">{admin.user_name}</span><Link href="/" className="rounded-control border border-line px-3 py-2 font-medium">Passenger site</Link></div>
    </div></header>
    <main className="mx-auto max-w-7xl px-5 py-8">
      <p className="text-sm font-medium uppercase tracking-sign text-accent">Campus operations</p><h1 className="mt-2 text-3xl ">Admin portal</h1>
      <p className="mt-2 text-base text-muted">Manage shuttle service and review passenger activity.</p>
      {summary.error && <ErrorNotice className="mt-4 text-base">{summary.error}</ErrorNotice>}
      <div className="admin-summary">{Object.entries(statsLabels).map(([key, label]) => <div key={key} className="admin-total">
        <p className="text-sm font-medium text-muted">{label}</p><p className="mt-2 text-2xl font-medium">{display(summary.data?.[key])}</p></div>)}</div>
      <nav aria-label="Admin sections" className="mb-5 flex gap-2 overflow-x-auto pb-2">{sections.map(key => <button key={key} disabled={busy} aria-pressed={key === resource} onClick={() => choose(key)}
        className={'shrink-0 rounded-control border px-4 py-2 text-base font-medium ' + (key === resource ? 'border-accent bg-signal-soft text-accent' : 'border-line bg-surface')}>{adminSections[key].label}</button>)}</nav>
      {resource === 'requests' && (
  <SharedRequestDemand revision={revision} />
)}
      <section className="admin-records">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-xl ">{definition.label}</h2>
          <p className="mt-1 max-w-2xl text-sm text-muted">{resource === 'requests' ? 'Approval records a decision. Create any additional departure separately in Schedules.' : resource === 'waitlist' ? 'See the waiting count for each trip. Activate another bus from the Schedules section; seats are assigned in queue order.' : definition.fields ? 'Create, edit or delete service records. Records in use cannot be deleted.' : 'Read-only records. No charges or refunds can be initiated here.'}</p></div>
          <div className="flex gap-2"><button aria-label="Refresh records" disabled={busy} onClick={() => refresh(value => value + 1)} className="rounded-control border p-2"><RefreshCw size={18} /></button>
            {definition.fields && resource !== 'waitlist' && <button disabled={busy} onClick={() => { setEditor({ row: null }); setError(''); }} className="button-primary flex items-center gap-2"><Plus size={16} /> Add</button>}</div>
        </div>
        {resource === 'trips' && activationOpen && (
  <form
    onSubmit={activate}
    className="mb-6 overflow-hidden rounded-panel border border-accent bg-signal-soft"
  >
    <div className="border-b border-accent bg-signal-soft px-5 py-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-label font-medium uppercase tracking-sign text-accent">
            Additional service
          </p>

          <h3 className="mt-1 text-lg  text-ink">
            Activate an additional bus
          </h3>

          <p className="mt-1 text-base text-muted">
            Passengers on the waitlist will be assigned seats in queue order.
          </p>
        </div>

        <span className="rounded-pill border border-accent bg-surface px-3 py-1.5 text-sm font-medium text-accent">
          Original trip #{activation.trip_id}
        </span>
      </div>
    </div>

    <div className="p-5">
      <div className="mb-5 rounded-control border border-warning bg-warning-soft p-4">
        <p className="text-sm font-medium text-warning">
          Before activating
        </p>

        <p className="mt-1 text-sm leading-5 text-warning">
          Enter an existing bus and driver. Check their availability
          before activating. The new trip keeps the original route
          and day.
        </p>
      </div>

      <label className="block mb-4 text-sm font-bold">Travel date
        <input required type="date" value={activation.travel_date} onChange={event => setActivation(current => ({...current, travel_date: event.target.value}))} className="mt-1 block rounded-lg border p-2 text-slate-900" />
      </label>
      <div className="grid gap-4 sm:grid-cols-3">
        <label className="block">
          <span className="text-sm font-medium text-ink">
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
            className="mt-1.5 block w-full rounded-control border border-line-strong bg-surface px-3 py-2.5 text-base outline-none transition focus:border-accent focus:ring-2 focus:ring-accent"
          />
        </label>

        <label className="block">
          <span className="text-sm font-medium text-ink">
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
            className="mt-1.5 block w-full rounded-control border border-line-strong bg-surface px-3 py-2.5 text-base outline-none transition focus:border-accent focus:ring-2 focus:ring-accent"
          />
        </label>

        <label className="block">
          <span className="text-sm font-medium text-ink">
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
            className="mt-1.5 block w-full rounded-control border border-line-strong bg-surface px-3 py-2.5 text-base outline-none transition focus:border-accent focus:ring-2 focus:ring-accent"
          />
        </label>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={busy}
          className="button-primary"
        >
          {busy ? 'Activating…' : 'Activate bus and assign seats'}
        </button>

        <button
          type="button"
          disabled={busy}
          onClick={() => setActivationOpen(false)}
          className="rounded-control border border-line bg-surface px-5 py-2.5 text-base font-medium text-ink transition hover:bg-canvas"
        >
          Cancel
        </button>
      </div>
    </div>
  </form>
)}
        {message && <p role="status" className="mb-4 rounded-control bg-success-soft p-3 text-base text-success">{message}</p>}
        {!editor && error && <ErrorNotice className="mb-4 rounded-control p-3 text-base">{error}</ErrorNotice>}
        {result.loading && <LoadingState label="Loading records…" />}
        {result.error && <ErrorNotice className="py-6 text-base">{result.error} <Link href="/login" className="underline">Sign in</Link></ErrorNotice>}
        {result.data && <><div className="admin-table-scroll"><table className="w-full text-left text-base"><thead className="bg-canvas"><tr>
          {columns.map(column => <th key={column} className="whitespace-nowrap p-3">{columnLabels[column] || column.replaceAll('_', ' ')}</th>)}{hasActions && <th className="p-3">Actions</th>}
        </tr></thead><tbody>{rows.map((row, index) => <tr key={resource === 'stopOrder' ? String(row.route_id) + ':' + row.sequence_no : String(row[definition.id] ?? index)} className="border-t border-line">
          {columns.map(column => <td key={column} data-numeric={/(?:_id|_no)$/.test(column) || ['fare', 'paid', 'amount', 'available_seats', 'waiting_count', 'capacity', 'dept_time', 'total_req'].includes(column)} className="whitespace-nowrap p-3">{column === 'status' ? <StatusBadge status={display(row[column])} /> : display(row[column])}</td>)}
          {hasActions && <td className="whitespace-nowrap p-3"><div className="flex gap-3">
            {resource === 'trips' && <button disabled={busy} className="font-medium text-accent" onClick={() => { setActivation({ trip_id: String(row.trip_id), bus_id: '', d_id: '', dept_time: String(row.dept_time || '').slice(0,5), travel_date: '' }); setError(''); setMessage(''); setActivationOpen(true); }}>Activate additional bus</button>}
            {resource === 'requests' ? row.status === 'Pending' ? <>
              <button disabled={busy} className="font-medium text-accent" onClick={() => confirm({ action: 'approve', id: row.request_id }, 'Approve this request? This will not create a new trip automatically.')}>Approve</button>
              <button disabled={busy} className="text-danger" onClick={() => confirm({ action: 'reject', id: row.request_id }, 'Reject this request?')}>Reject</button>
            </> : <span className="text-sm text-muted">Reviewed</span> : resource === 'waitlist' ? <>
              <button disabled={busy} className="font-medium text-accent" onClick={() => confirm({ action: 'promote', id: row.waitlist_id }, 'Promote this passenger and create one reservation?')}>Promote</button>
              <button disabled={busy} className="text-danger" onClick={() => confirm({ action: 'remove', id: row.waitlist_id }, 'Remove this passenger from the queue?')}>Remove</button>
            </> : <>
              <button disabled={busy} className="font-medium text-accent" onClick={() => { setEditor({ row }); setError(''); }}>Edit</button>
              <button disabled={busy} className="text-danger" onClick={() => confirm({ action: 'delete', id: row[definition.id] }, 'Delete this record? Records in use cannot be deleted.')}>Delete</button>
            </>}
          </div></td>}
        </tr>)}</tbody></table></div>
          {!rows.length && <p className="py-10 text-center text-base text-muted">No records to show.</p>}
          <div className="mt-5 flex items-center justify-end gap-5 text-base"><button disabled={page === 1 || busy} className="disabled:opacity-40" onClick={() => setPage(value => value - 1)}>Previous</button>
            <span>Page {page}</span><button disabled={!result.data.hasMore || busy} className="disabled:opacity-40" onClick={() => setPage(value => value + 1)}>Next</button></div>
        </>}
      </section>
      <p className="mt-5 text-sm text-muted">Changes are recorded in the admin audit log. Payments shown are database records; this panel does not process money.</p>
    </main>
    {editor && <RecordEditor key={resource + ':' + String(editor.row?.[definition.id] ?? 'new')} resource={resource} row={editor.row} busy={busy} error={error} onClose={() => setEditor(null)} onSave={perform} />}
  </div>;
}
