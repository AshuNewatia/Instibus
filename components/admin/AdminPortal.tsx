'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import type { SubmitEvent } from 'react';
import { Bus, Plus, RefreshCw, X } from 'lucide-react';
import { adminSections } from '@/lib/admin/resources';
import { useResource } from '@/lib/useResource';
import type { AdminIdentity, AdminPageData, AdminResource, AdminRow } from '@/types/admin';

const sections = Object.keys(adminSections) as AdminResource[];
const statsLabels = { trips: 'Scheduled trips', bookings: 'Reserved seats', pending_requests: 'Pending requests', waiting: 'On the waitlist', recorded_payments: 'Recorded payments (INR)' };
const columnLabels: Record<string, string> = {
  bus_id: 'Bus ID', bus_no: 'Bus number', d_id: 'Driver ID', d_name: 'Driver', license_no: 'Licence', phone_no: 'Phone',
  route_id: 'Route ID', trip_id: 'Trip ID', user_id: 'Passenger ID', user_name: 'Passenger', booking_id: 'Booking ID',
  payment_id: 'Payment ID', request_id: 'Request ID', waitlist_id: 'Waitlist ID', dept_time: 'Departure', day_of_week: 'Day',
  available_seats: 'Seats left', req_location: 'Pickup', total_req: 'Passengers', date_and_time: 'Requested time',
  queue_no: 'Queue', fare: 'Fare (INR)', paid: 'Paid (INR)', amount: 'Amount (INR)', stop_id: 'Stop ID',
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
    className="m-auto max-h-[90vh] w-[min(92vw,520px)] overflow-y-auto rounded-2xl border border-slate-200 p-6 shadow-2xl backdrop:bg-slate-950/60">
    <div className="mb-5 flex items-center justify-between gap-4"><h2 id="admin-editor-title" className="text-xl font-extrabold">{row ? 'Edit' : 'Add'} {definition.label.toLowerCase()}</h2>
      <button aria-label="Close editor" disabled={busy} onClick={onClose}><X size={20} /></button></div>
    {['trips', 'waitlist'].includes(resource) && <p className="mb-4 text-xs text-slate-500">Use the IDs displayed in the other admin sections. Waitlisted passengers join the end of the selected trip’s queue.</p>}
    <form onSubmit={submit} className="space-y-4">
      {Object.entries(definition.fields || {}).map(([key, field]) => <label key={key} className="block text-sm font-semibold">{field.label}
        {field.type === 'select' ? <select required name={key} defaultValue={row ? String(row[key]) : field.options?.[0]} className="mt-1 block w-full rounded-lg border border-slate-300 bg-white p-2.5">
          {field.options?.map(option => <option key={option}>{option}</option>)}</select> :
          <input required name={key} type={field.type} min={field.min} max={field.max} maxLength={field.maxLength}
            step={field.step || (field.type === 'time' ? '1' : undefined)} defaultValue={row?.[key] == null ? '' : String(row[key])}
            className="mt-1 block w-full rounded-lg border border-slate-300 p-2.5" />}
      </label>)}
      {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      <div className="flex justify-end gap-3 pt-2"><button type="button" disabled={busy} onClick={onClose} className="rounded-lg border px-4 py-2">Cancel</button>
        <button disabled={busy} className="rounded-lg bg-teal-700 px-4 py-2 font-bold text-white disabled:opacity-50">{busy ? 'Saving…' : 'Save'}</button></div>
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
  function choose(key: AdminResource) { setResource(key); setPage(1); setMessage(''); setError(''); }
  function confirm(body: Record<string, unknown>, text: string) { if (window.confirm(text)) void perform(body); }

  return <div className="min-h-screen bg-slate-50 text-slate-900">
    <header className="border-b border-slate-700 bg-slate-950 text-white"><div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-5">
      <Link href="/admin" className="flex items-center gap-3 font-black"><span className="rounded-lg bg-teal-200 p-2 text-slate-950"><Bus size={22} /></span> INSTIBUS ADMIN</Link>
      <div className="flex items-center gap-4 text-sm"><span className="text-slate-300">{admin.user_name}</span><Link href="/" className="rounded-lg border border-slate-600 px-3 py-2 font-semibold">Passenger site</Link></div>
    </div></header>
    <main className="mx-auto max-w-7xl px-5 py-8">
      <p className="text-xs font-bold uppercase tracking-[0.18em] text-teal-700">Campus operations</p><h1 className="mt-2 text-3xl font-black">Admin portal</h1>
      <p className="mt-2 text-sm text-slate-600">Manage shuttle service and review passenger activity.</p>
      {summary.error && <p role="alert" className="mt-4 text-sm text-red-700">{summary.error}</p>}
      <div className="my-7 grid grid-cols-2 gap-3 lg:grid-cols-5">{Object.entries(statsLabels).map(([key, label]) => <div key={key} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <p className="text-xs font-semibold text-slate-500">{label}</p><p className="mt-2 text-2xl font-black">{display(summary.data?.[key])}</p></div>)}</div>
      <nav aria-label="Admin sections" className="mb-5 flex gap-2 overflow-x-auto pb-2">{sections.map(key => <button key={key} disabled={busy} aria-pressed={key === resource} onClick={() => choose(key)}
        className={'shrink-0 rounded-xl border px-4 py-2 text-sm font-bold ' + (key === resource ? 'border-teal-700 bg-teal-700 text-white' : 'border-slate-200 bg-white')}>{adminSections[key].label}</button>)}</nav>
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-xl font-extrabold">{definition.label}</h2>
          <p className="mt-1 max-w-2xl text-xs text-slate-500">{resource === 'requests' ? 'Approval records a decision. Create any additional departure separately in Schedules.' : resource === 'waitlist' ? 'Promote the first queued passenger to a reservation when seats are available.' : definition.fields ? 'Create, edit or delete service records. Records in use cannot be deleted.' : 'Read-only records. No charges or refunds can be initiated here.'}</p></div>
          <div className="flex gap-2"><button aria-label="Refresh records" disabled={busy} onClick={() => refresh(value => value + 1)} className="rounded-lg border p-2"><RefreshCw size={18} /></button>
            {definition.fields && <button disabled={busy} onClick={() => { setEditor({ row: null }); setError(''); }} className="flex items-center gap-2 rounded-lg bg-teal-700 px-3 py-2 text-sm font-bold text-white"><Plus size={16} /> Add</button>}</div>
        </div>
        {message && <p role="status" className="mb-4 rounded-lg bg-green-50 p-3 text-sm text-green-800">{message}</p>}
        {!editor && error && <p role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p>}
        {result.loading && <p className="py-10 text-center text-sm text-slate-500">Loading records…</p>}
        {result.error && <p role="alert" className="py-6 text-sm text-red-700">{result.error} <Link href="/login" className="underline">Sign in</Link></p>}
        {result.data && <><div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead className="bg-slate-50"><tr>
          {columns.map(column => <th key={column} className="whitespace-nowrap p-3">{columnLabels[column] || column.replaceAll('_', ' ')}</th>)}{hasActions && <th className="p-3">Actions</th>}
        </tr></thead><tbody>{rows.map((row, index) => <tr key={resource === 'stopOrder' ? String(row.route_id) + ':' + row.sequence_no : String(row[definition.id] ?? index)} className="border-t border-slate-100">
          {columns.map(column => <td key={column} className="whitespace-nowrap p-3">{display(row[column])}</td>)}
          {hasActions && <td className="whitespace-nowrap p-3"><div className="flex gap-3">
            {resource === 'requests' ? row.status === 'Pending' ? <>
              <button disabled={busy} className="font-bold text-teal-700" onClick={() => confirm({ action: 'approve', id: row.request_id }, 'Approve this request? This will not create a new trip automatically.')}>Approve</button>
              <button disabled={busy} className="text-red-700" onClick={() => confirm({ action: 'reject', id: row.request_id }, 'Reject this request?')}>Reject</button>
            </> : <span className="text-xs text-slate-500">Reviewed</span> : resource === 'waitlist' ? <>
              <button disabled={busy} className="font-bold text-teal-700" onClick={() => confirm({ action: 'promote', id: row.waitlist_id }, 'Promote this passenger and create one reservation?')}>Promote</button>
              <button disabled={busy} className="text-red-700" onClick={() => confirm({ action: 'remove', id: row.waitlist_id }, 'Remove this passenger from the queue?')}>Remove</button>
            </> : <>
              <button disabled={busy} className="font-bold text-teal-700" onClick={() => { setEditor({ row }); setError(''); }}>Edit</button>
              <button disabled={busy} className="text-red-700" onClick={() => confirm({ action: 'delete', id: row[definition.id] }, 'Delete this record? Records in use cannot be deleted.')}>Delete</button>
            </>}
          </div></td>}
        </tr>)}</tbody></table></div>
          {!rows.length && <p className="py-10 text-center text-sm text-slate-500">No records to show.</p>}
          <div className="mt-5 flex items-center justify-end gap-5 text-sm"><button disabled={page === 1 || busy} className="disabled:opacity-40" onClick={() => setPage(value => value - 1)}>Previous</button>
            <span>Page {page}</span><button disabled={!result.data.hasMore || busy} className="disabled:opacity-40" onClick={() => setPage(value => value + 1)}>Next</button></div>
        </>}
      </section>
      <p className="mt-5 text-xs text-slate-500">Changes are recorded in the admin audit log. Payments shown are database records; this panel does not process money.</p>
    </main>
    {editor && <RecordEditor key={resource + ':' + String(editor.row?.[definition.id] ?? 'new')} resource={resource} row={editor.row} busy={busy} error={error} onClose={() => setEditor(null)} onSave={perform} />}
  </div>;
}
