'use client';
import ErrorNotice from '@/components/ErrorNotice';


import { useState } from 'react';
import StatusBadge from '../StatusBadge';
import LoadingState from '../LoadingState';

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
    <div className="admin-demand mb-6">
      <div>
        <p className="text-sm font-medium uppercase tracking-sign text-accent">
          Passenger demand
        </p>

        <h3 className="mt-1 text-lg  text-ink">
          Shared trip requests
        </h3>

        <p className="mt-1 text-base text-muted">
          Total seats represent unpaid requests, not confirmed
          bus bookings.
        </p>
      </div>

      {message && (
        <p
          role="status"
          className="mt-4 rounded-control bg-success-soft p-3 text-base font-medium text-success"
        >
          {message}
        </p>
      )}

      {actionError && (
        <ErrorNotice className="mt-4 rounded-control p-3 text-base">
          {actionError}
        </ErrorNotice>
      )}

      {loading && (
        <LoadingState label="Loading shared requests…" compact />
      )}

      {error && (
        <ErrorNotice className="mt-4 text-base">
          {error}
        </ErrorNotice>
      )}

      <div className="admin-table-scroll mt-4">
        <table className="w-full text-left text-base">
          <thead>
            <tr className="border-b border-accent text-muted">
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
                  className="border-b border-accent"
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

                  <td className="p-2 font-medium text-accent">
                    {request.reserved_seats}
                  </td>

                  <td className="p-2">
                    <StatusBadge status={request.status} />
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
                          className="button-secondary"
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
                          className="rounded-control border border-danger bg-surface px-3 py-2 text-sm font-medium text-danger transition hover:bg-danger-soft disabled:opacity-50"
                        >
                          Reject
                        </button>
                      </div>
                    ) : (
                      <span className="text-sm text-muted">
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
        <p className="mt-4 text-base text-muted">
          No shared trip requests yet.
        </p>
      )}
    </div>
  );
}