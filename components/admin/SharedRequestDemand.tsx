'use client';

import { useState } from 'react';
import type { SubmitEvent } from 'react';
import { CheckCircle2, CircleAlert, Clock3 } from 'lucide-react';

import { useResource } from '@/lib/useResource';

type RequestRow = {
  id: number | string;
  origin: string;
  destination: string;
  departure_local: string;
  status: string;
  trip_id: number | null;
  user_name: string;
  reserved_seats: number;
};

type Bus = { bus_id: number; bus_no: string; capacity: number };
type Driver = { d_id: number; d_name: string };
type Route = { route_id: number; origin: string; destination: string; fare: number | string };

interface Payload {
  requests: RequestRow[];
  buses: Bus[];
  drivers: Driver[];
  routes: Route[];
}

interface SharedRequestDemandProps {
  revision: number;
}

const select =
  'mt-1 min-h-12 w-full rounded-[14px] border border-line bg-background px-3 py-2 text-base text-ink';

export default function SharedRequestDemand({
  revision,
}: SharedRequestDemandProps) {
  const [localRevision, setLocalRevision] = useState(0);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [actionError, setActionError] = useState('');

  // The request currently being approved, and the choices made for it.
  const [approving, setApproving] = useState<RequestRow | null>(null);
  const [form, setForm] = useState({ route_id: '', bus_id: '', d_id: '' });

  const { data, loading, error } = useResource<Payload>(
    '/api/admin/shared-requests',
    revision + localRevision
  );

  const requests = data?.requests;

  function routesFor(request: RequestRow) {
    return (data?.routes || []).filter(
      (route) =>
        route.origin.toLowerCase() === request.origin.toLowerCase() &&
        route.destination.toLowerCase() === request.destination.toLowerCase()
    );
  }

  function startApprove(request: RequestRow) {
    const matches = routesFor(request);

    setApproving(request);
    setForm({
      route_id: matches.length === 1 ? String(matches[0].route_id) : '',
      bus_id: '',
      d_id: '',
    });
    setMessage('');
    setActionError('');
  }

  async function send(body: Record<string, unknown>) {
    setBusy(true);
    setMessage('');
    setActionError('');

    try {
      const response = await fetch('/api/admin/shared-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Could not update the request.');
      }

      setMessage(result.message);
      setApproving(null);
      setLocalRevision((value) => value + 1);
    } catch (failure) {
      // Kept open on failure so a scheduling conflict can be fixed by picking another bus/driver.
      setActionError(
        failure instanceof Error
          ? failure.message
          : 'Could not update the request.'
      );
    } finally {
      setBusy(false);
    }
  }

  function approve(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!approving) return;

    void send({
      request_id: Number(approving.id),
      action: 'approve',
      bus_id: Number(form.bus_id),
      d_id: Number(form.d_id),
      ...(form.route_id ? { route_id: Number(form.route_id) } : {}),
    });
  }

  function reject(request: RequestRow) {
    if (!window.confirm('Reject this trip request?')) return;

    void send({ request_id: Number(request.id), action: 'reject' });
  }

  const matchesForApproving = approving ? routesFor(approving) : [];
  const chosenBus = data?.buses.find((bus) => String(bus.bus_id) === form.bus_id);

  return (
    <div className="mb-6 rounded-2xl border border-line bg-surface p-4 sm:p-5">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-accent">
          Passenger demand
        </p>

        <h3 className="mt-1 font-heading text-lg font-bold text-ink">
          Shared trip requests
        </h3>

        <p className="mt-1 text-base leading-6 text-muted">
          Seats here are unpaid interest, not bookings. Approving a request
          creates a real trip on that date, open for normal booking.
        </p>
      </div>

      {message && (
        <p role="status" className="mt-4 rounded-[14px] border border-accent bg-accent-soft p-3 text-sm font-semibold text-ink">
          {message}
        </p>
      )}

      {actionError && !approving && (
        <p role="alert" className="mt-4 rounded-[14px] border border-danger bg-danger-surface p-3 text-sm text-danger">
          {actionError}
        </p>
      )}

      {loading && (
        <p className="mt-4 text-base text-muted">Loading shared requests…</p>
      )}

      {error && (
        <p role="alert" className="mt-4 rounded-[14px] bg-danger-surface p-3 text-sm text-danger">{error}</p>
      )}

      {approving && (
        <form
          onSubmit={approve}
          className="mt-4 grid gap-3 rounded-2xl border border-line bg-background p-4 sm:grid-cols-3"
        >
          <p className="text-base font-bold text-ink sm:col-span-3">
            Approve request #{approving.id}: {approving.origin} →{' '}
            {approving.destination}, {approving.departure_local} IST
            {' '}({approving.reserved_seats} seat
            {approving.reserved_seats === 1 ? '' : 's'} requested)
          </p>

          <label className="text-sm font-semibold text-ink">
            Route
            <select
              required={matchesForApproving.length !== 1}
              value={form.route_id}
              onChange={(event) => setForm({ ...form, route_id: event.target.value })}
              className={select}
            >
              {matchesForApproving.length !== 1 && <option value="">Choose a route…</option>}
              {(matchesForApproving.length ? matchesForApproving : data?.routes || []).map((route) => (
                <option key={route.route_id} value={route.route_id}>
                  #{route.route_id} {route.origin} → {route.destination} (₹{Number(route.fare).toFixed(2)})
                </option>
              ))}
            </select>
          </label>

          <label className="text-sm font-semibold text-ink">
            Bus
            <select
              required
              value={form.bus_id}
              onChange={(event) => setForm({ ...form, bus_id: event.target.value })}
              className={select}
            >
              <option value="">Choose a bus…</option>
              {data?.buses.map((bus) => (
                <option key={bus.bus_id} value={bus.bus_id}>
                  {bus.bus_no} ({bus.capacity} seats)
                </option>
              ))}
            </select>
          </label>

          <label className="text-sm font-semibold text-ink">
            Driver
            <select
              required
              value={form.d_id}
              onChange={(event) => setForm({ ...form, d_id: event.target.value })}
              className={select}
            >
              <option value="">Choose a driver…</option>
              {data?.drivers.map((driver) => (
                <option key={driver.d_id} value={driver.d_id}>
                  {driver.d_name}
                </option>
              ))}
            </select>
          </label>

          {chosenBus && approving.reserved_seats > chosenBus.capacity && (
            <p className="text-sm font-semibold text-warn sm:col-span-3">
              {approving.reserved_seats} seats were requested but this bus has only{' '}
              {chosenBus.capacity}.
            </p>
          )}

          {actionError && (
            <p role="alert" className="rounded-[14px] border border-danger bg-danger-surface p-3 text-sm text-danger sm:col-span-3">
              {actionError}
            </p>
          )}

          <div className="flex gap-2 sm:col-span-3">
            <button
              type="submit"
              disabled={busy}
              className="min-h-12 rounded-[14px] bg-accent px-5 text-sm font-bold text-on-accent disabled:opacity-50"
            >
              {busy ? 'Creating trip…' : 'Approve and create trip'}
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={() => { setApproving(null); setActionError(''); }}
              className="min-h-11 rounded-[14px] border border-line bg-surface px-5 text-sm font-bold text-ink hover:bg-accent-soft"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="mt-4 max-h-[55vh] overflow-auto rounded-[14px] border border-line">
        <table className="w-full min-w-max text-left text-sm">
          <thead>
            <tr className="border-b border-line bg-surface text-muted">
              {['ID', 'Route', 'Departure (IST)', 'Requested by', 'Seats', 'Status', 'Trip', 'Actions'].map((heading) => (
                <th key={heading} className="sticky top-0 z-10 whitespace-nowrap border-b border-line bg-surface px-3 py-2 text-xs font-bold uppercase tracking-wide">{heading}</th>
              ))}
            </tr>
          </thead>

          <tbody>
            {requests?.map((request) => (
              <tr key={request.id} className="border-b border-line transition-colors hover:bg-accent-soft/50">
                <td className="px-3 py-2 font-mono tabular-nums">{request.id}</td>

                <td className="whitespace-nowrap px-3 py-2 font-semibold text-ink">
                  {request.origin}
                  {' → '}
                  {request.destination}
                </td>

                <td className="whitespace-nowrap px-3 py-2 font-mono text-sm tabular-nums text-muted">{request.departure_local}</td>

                <td className="whitespace-nowrap px-3 py-2">{request.user_name}</td>

                <td className="px-3 py-2 font-mono font-bold tabular-nums text-ink">{request.reserved_seats}</td>

                <td className="p-2">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-bold ${
                      request.status === 'Approved'
                        ? 'border-line bg-surface text-ink'
                        : request.status === 'Rejected'
                          ? 'border-danger bg-danger-surface text-danger'
                          : 'border-warn bg-warn-surface text-warn'
                    }`}
                  >
                    {request.status === 'Approved' ? <CheckCircle2 className="h-3.5 w-3.5" /> : request.status === 'Rejected' ? <CircleAlert className="h-3.5 w-3.5" /> : <Clock3 className="h-3.5 w-3.5" />}
                    {request.status}
                  </span>
                </td>

                <td className="whitespace-nowrap px-3 py-2 text-sm text-muted">
                  {request.trip_id
                    ? `Trip #${request.trip_id}`
                    : request.status === 'Approved'
                      ? 'No trip created'
                      : '—'}
                </td>

                <td className="whitespace-nowrap px-3 py-2">
                  {request.status === 'Pending' ? (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => startApprove(request)}
                        className="min-h-10 rounded-lg bg-accent px-3 text-xs font-bold text-on-accent disabled:opacity-50"
                      >
                        Approve
                      </button>

                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => reject(request)}
                        className="min-h-10 rounded-lg border border-danger bg-surface px-3 text-xs font-bold text-danger hover:bg-danger-surface disabled:opacity-50"
                      >
                        Reject
                      </button>
                    </div>
                  ) : (
                    <span className="text-sm text-muted">Reviewed</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {requests?.length === 0 && (
        <p className="mt-4 text-base text-muted">No shared trip requests yet.</p>
      )}
    </div>
  );
}
