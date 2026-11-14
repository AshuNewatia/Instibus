'use client';

import { useState } from 'react';

import { useResource } from '@/lib/useResource';

type RequestRow = {
  id: number | string;
  origin: string;
  destination: string;
  departure_local: string;
  status: string;
  user_name: string;
  reserved_seats: number;
};

interface SharedRequestDemandProps {
  revision: number;
}

export default function SharedRequestDemand({
  revision,
}: SharedRequestDemandProps) {
  const [localRevision, setLocalRevision] = useState(0);

  const [busyId, setBusyId] = useState<string | null>(null);

  const [message, setMessage] = useState('');

  const [actionError, setActionError] = useState('');

  const {
    data,
    loading,
    error,
  } = useResource<RequestRow[]>(
    '/api/admin/shared-requests',
    revision + localRevision
  );

  async function updateRequest(
    requestId: number | string,
    action: 'approve' | 'reject'
  ) {
    const confirmed = window.confirm(
      action === 'approve'
        ? 'Approve this trip request? This does not create a bus automatically.'
        : 'Reject this trip request?'
    );

    if (!confirmed) {
      return;
    }

    setBusyId(String(requestId));
    setMessage('');
    setActionError('');

    try {
      const response = await fetch(
        '/api/admin/shared-requests',
        {
          method: 'POST',

          headers: {
            'Content-Type': 'application/json',
          },

          body: JSON.stringify({
            request_id: Number(requestId),
            action,
          }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.error || 'Could not update the request.'
        );
      }

      setMessage(result.message);

      setLocalRevision((value) => value + 1);
    } catch (error) {
      setActionError(
        error instanceof Error
          ? error.message
          : 'Could not update the request.'
      );
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="mb-6 rounded-2xl border border-teal-200 bg-teal-50 p-5">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-teal-700">
          Passenger demand
        </p>

        <h3 className="mt-1 text-lg font-black text-slate-900">
          Shared trip requests
        </h3>

        <p className="mt-1 text-sm text-slate-600">
          Total seats represent unpaid requests, not confirmed
          bus bookings.
        </p>
      </div>

      {message && (
        <p
          role="status"
          className="mt-4 rounded-lg bg-green-100 p-3 text-sm font-semibold text-green-800"
        >
          {message}
        </p>
      )}

      {actionError && (
        <p
          role="alert"
          className="mt-4 rounded-lg bg-red-100 p-3 text-sm text-red-800"
        >
          {actionError}
        </p>
      )}

      {loading && (
        <p className="mt-4 text-sm text-slate-600">
          Loading shared requests…
        </p>
      )}

      {error && (
        <p
          role="alert"
          className="mt-4 text-sm text-red-700"
        >
          {error}
        </p>
      )}

      <div className="mt-4 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-teal-200 text-slate-600">
              <th className="whitespace-nowrap p-2">
                ID
              </th>

              <th className="whitespace-nowrap p-2">
                Route
              </th>

              <th className="whitespace-nowrap p-2">
                Departure (IST)
              </th>

              <th className="whitespace-nowrap p-2">
                Requested by
              </th>

              <th className="whitespace-nowrap p-2">
                Seats
              </th>

              <th className="whitespace-nowrap p-2">
                Status
              </th>

              <th className="whitespace-nowrap p-2">
                Actions
              </th>
            </tr>
          </thead>

          <tbody>
            {data?.map((request) => {
              const isBusy =
                busyId === String(request.id);

              return (
                <tr
                  key={request.id}
                  className="border-b border-teal-100"
                >
                  <td className="p-2">
                    {request.id}
                  </td>

                  <td className="whitespace-nowrap p-2">
                    {request.origin}
                    {' → '}
                    {request.destination}
                  </td>

                  <td className="whitespace-nowrap p-2">
                    {request.departure_local}
                  </td>

                  <td className="whitespace-nowrap p-2">
                    {request.user_name}
                  </td>

                  <td className="p-2 font-bold text-teal-800">
                    {request.reserved_seats}
                  </td>

                  <td className="p-2">
                    <span
                      className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ${
                        request.status === 'Approved'
                          ? 'bg-green-100 text-green-800'
                          : request.status === 'Rejected'
                            ? 'bg-red-100 text-red-800'
                            : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {request.status}
                    </span>
                  </td>

                  <td className="whitespace-nowrap p-2">
                    {request.status === 'Pending' ? (
                      <div className="flex gap-2">
                        <button
                          type="button"
                          disabled={busyId !== null}
                          onClick={() =>
                            updateRequest(
                              request.id,
                              'approve'
                            )
                          }
                          className="rounded-lg bg-teal-700 px-3 py-2 text-xs font-bold text-white transition hover:bg-teal-800 disabled:opacity-50"
                        >
                          {isBusy
                            ? 'Saving…'
                            : 'Approve'}
                        </button>

                        <button
                          type="button"
                          disabled={busyId !== null}
                          onClick={() =>
                            updateRequest(
                              request.id,
                              'reject'
                            )
                          }
                          className="rounded-lg border border-red-300 bg-white px-3 py-2 text-xs font-bold text-red-700 transition hover:bg-red-50 disabled:opacity-50"
                        >
                          Reject
                        </button>
                      </div>
                    ) : (
                      <span className="text-xs text-slate-500">
                        Reviewed
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {data?.length === 0 && (
        <p className="mt-4 text-sm text-slate-600">
          No shared trip requests yet.
        </p>
      )}
    </div>
  );
}