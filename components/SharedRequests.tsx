'use client';
import ErrorNotice from '@/components/ErrorNotice';


import {
  useEffect,
  useState,
} from 'react';

import StatusBadge from './StatusBadge';
import LoadingState from './LoadingState';

import { useResource } from '@/lib/useResource';

type RequestRow = {
  id: string | number;
  origin: string;
  destination: string;
  departure_local: string;
  status: string;
  reserved_seats: number;
  my_seats: number;
};

interface SharedRequestsProps {
  create?: boolean;
}

export default function SharedRequests({
  create = false,
}: SharedRequestsProps) {
  const [revision, refresh] = useState(0);

  const [busy, setBusy] = useState(false);

  const [message, setMessage] = useState('');

  const [target, setTarget] = useState<string | null>(null);

  const [seatCounts, setSeatCounts] = useState<
    Record<string, number>
  >({});

  const {
    data,
    loading,
    error,
  } = useResource<RequestRow[]>(
    '/api/shared-requests',
    revision
  );

  useEffect(() => {
    if (
      target &&
      data?.some((item) => String(item.id) === target)
    ) {
      document
        .getElementById('shared-request-' + target)
        ?.scrollIntoView({
          behavior: 'smooth',
          block: 'center',
        });
    }
  }, [target, data]);

  async function send(payload: object) {
    setBusy(true);
    setMessage('');

    try {
      const response = await fetch('/api/shared-requests', {
        method: 'POST',

        headers: {
          'Content-Type': 'application/json',
        },

        body: JSON.stringify(payload),
      });

      const result = await response.json();

      if (!response.ok) {
        if (result.existing_id) {
          setTarget(String(result.existing_id));

          refresh((value) => value + 1);
        }

        throw new Error(
          result.error || 'Request failed.'
        );
      }

      setTarget(String(result.id));

      setMessage(
        'Saved successfully. These are unpaid expressions of interest; a bus seat is not yet confirmed.'
      );

      refresh((value) => value + 1);
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : 'Request failed.'
      );
    } finally {
      setBusy(false);
    }
  }

  const field =
    'mt-1 w-full rounded-control border border-line-strong bg-canvas px-3 py-2 text-ink';

  return (
    <section className="shared-requests mx-auto max-w-7xl px-4 py-10 text-ink">
      <div>
        <p className="text-sm font-medium uppercase tracking-sign text-accent">
          Community requests
        </p>

        <h2 className="mt-2 text-2xl ">
          Requested trips
        </h2>

        <p className="mt-2 font-mono text-base text-muted">
          Join a request without paying. A request is not a
          confirmed bus booking.
        </p>
      </div>

      {create && (
        <form
          className="request-create-form my-6 grid gap-5 sm:grid-cols-2"
          onSubmit={(event) => {
            event.preventDefault();

            const form = new FormData(event.currentTarget);

            void send({
              action: 'create',
              origin: form.get('origin'),
              destination: form.get('destination'),
              departure_local: form.get('departure_local'),
              seats: Number(form.get('seats')),
            });
          }}
        >
          <label className="text-base font-medium">
            Pickup

            <input
              name="origin"
              required
              maxLength={100}
              placeholder="Enter pickup point"
              className={field}
            />
          </label>

          <label className="text-base font-medium">
            Drop

            <input
              name="destination"
              required
              maxLength={100}
              placeholder="Enter drop point"
              className={field}
            />
          </label>

          <label className="text-base font-medium">
            Date and time — India time

            <input
              name="departure_local"
              type="datetime-local"
              required
              className={field}
            />
          </label>

          <label className="text-base font-medium">
            Number of seats

            <input
              name="seats"
              type="number"
              min="1"
              max="5"
              defaultValue="1"
              required
              className={field}
            />
          </label>

          <button
            type="submit"
            disabled={busy}
            className="button-primary sm:col-span-2"
          >
            {busy
              ? 'Submitting…'
              : 'Create trip request'}
          </button>
        </form>
      )}

      {message && (
        <p
          role="status"
          className="my-4 rounded-control bg-subtle p-3 text-base"
        >
          {message}
        </p>
      )}

      {error && (
        <ErrorNotice className="my-4 text-base">
          {error}
        </ErrorNotice>
      )}

      {loading && (
        <LoadingState label="Loading requests…" compact />
      )}

      <div className="request-list mt-5">
        {data?.map((item) => (
          <article
            key={item.id}
            id={'shared-request-' + item.id}
            className={`request-row ${
              target === String(item.id)
                ? 'border-accent ring-2 ring-accent'
                : 'border-line'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-medium text-accent">
                REQUEST #{item.id}
              </p>

              <StatusBadge status={item.status} />
            </div>

            <h3 className="mt-3 text-lg ">
              {item.origin} → {item.destination}
            </h3>

            <p className="mt-2 font-mono text-base text-muted">
              {item.departure_local.replace('T', ' · ')}
              {' '}IST
            </p>

            <p className="mt-2 font-mono text-base text-muted">
              {item.reserved_seats}{' '}
              {item.reserved_seats === 1 ? 'seat' : 'seats'}
              {' '}requested
            </p>

            {item.my_seats > 0 ? (
              <p className="mt-4 rounded-control bg-signal-soft p-3 text-base font-medium text-accent">
                You reserved {item.my_seats}{' '}
                {item.my_seats === 1 ? 'seat' : 'seats'}
                {' '}on this request.
              </p>
            ) : item.status === 'Pending' ? (
              <div className="mt-4 flex items-end gap-3">
                <label className="w-24 text-sm font-medium">
                  Seats

                  <input
                    type="number"
                    min="1"
                    max="5"
                    value={
                      seatCounts[String(item.id)] ?? 1
                    }
                    onChange={(event) =>
                      setSeatCounts((previous) => ({
                        ...previous,

                        [String(item.id)]:
                          Number(event.target.value),
                      }))
                    }
                    className={field}
                  />
                </label>

                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    void send({
                      action: 'reserve',
                      request_id: Number(item.id),

                      seats:
                        seatCounts[String(item.id)] ?? 1,
                    })
                  }
                  className="button-secondary"
                >
                  Reserve on request
                </button>
              </div>
            ) : (
              <p className="mt-4 text-base text-muted">
                This request is no longer open.
              </p>
            )}
          </article>
        ))}
      </div>

      {data?.length === 0 && (
        <div className="mt-5 rounded-panel border border-dashed border-line bg-surface p-8 text-center">
          <p className="font-medium">
            No upcoming requests yet
          </p>

          <p className="mt-2 font-mono text-base text-muted">
            Create a request for a different trip time.
          </p>
        </div>
      )}
    </section>
  );
}