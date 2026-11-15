'use client';

import {
  useEffect,
  useState,
} from 'react';

import { useResource } from '@/lib/useResource';

type RequestRow = {
  id: string | number;
  origin: string;
  destination: string;
  departure_local: string;
  status: string;
  reserved_seats: number;
  my_seats: number;
  trip_id: number | null;
};

interface SharedRequestsProps {
  create?: boolean;
  // Opens the normal booking flow for a real trip (switches to the Book tab).
  onBookTrip?: (tripId: number, travelDate: string) => void;
}

export default function SharedRequests({
  create = false,
  onBookTrip,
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
        // A real trip already runs near that time: take the user to book it.
        if (result.existing_trip && onBookTrip) {
          setMessage(
            (result.error || 'A trip already exists near that time.') +
              ' Opening it now.'
          );

          onBookTrip(
            Number(result.existing_trip.trip_id),
            String(result.existing_trip.travel_date)
          );

          return;
        }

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
    'mt-1 min-h-12 w-full rounded-[14px] border border-line bg-background px-3 py-2 text-base text-ink';

  return (
    <section className="mx-auto max-w-7xl px-4 py-10 text-ink">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-accent">
          Community requests
        </p>

        <h2 className="mt-2 font-heading text-2xl font-bold text-ink">
          Requested trips
        </h2>

        <p className="mt-2 text-base text-muted">
          Join a request without paying. A request is not a
          confirmed bus booking.
        </p>
      </div>

      {create && (
        <form
          className="my-6 grid gap-4 rounded-2xl border border-line bg-surface p-5 sm:grid-cols-2"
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
          <label className="text-sm font-semibold">
            Pickup

            <input
              name="origin"
              required
              maxLength={100}
              placeholder="Enter pickup point"
              className={field}
            />
          </label>

          <label className="text-sm font-semibold">
            Drop

            <input
              name="destination"
              required
              maxLength={100}
              placeholder="Enter drop point"
              className={field}
            />
          </label>

          <label className="text-sm font-semibold">
            Date and time — India time

            <input
              name="departure_local"
              type="datetime-local"
              required
              className={field}
            />
          </label>

          <label className="text-sm font-semibold">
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
            className="min-h-12 rounded-[14px] bg-accent px-5 py-3 font-bold text-on-accent disabled:opacity-50 sm:col-span-2"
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
          className="my-4 rounded-[14px] border border-line bg-accent-soft p-3 text-sm text-ink"
        >
          {message}
        </p>
      )}

      {error && (
        <p
          role="alert"
          className="my-4 rounded-[14px] bg-danger-surface p-3 text-sm text-danger"
        >
          {error}
        </p>
      )}

      {loading && (
        <p className="my-4 text-base text-muted">
          Loading requests…
        </p>
      )}

      <div className="mt-5 grid gap-4 md:grid-cols-2">
        {data?.map((item) => (
          <article
            key={item.id}
            id={'shared-request-' + item.id}
            className={`rounded-2xl border bg-surface p-5 ${
              target === String(item.id)
                ? 'border-accent ring-2 ring-accent-soft'
                : 'border-line'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold text-accent">
                REQUEST #{item.id}
              </p>

              <span className="rounded-lg border border-line bg-background px-3 py-1 text-xs font-semibold text-ink">
                {item.status}
              </span>
            </div>

            <h3 className="mt-3 font-heading text-lg font-bold text-ink">
              {item.origin} → {item.destination}
            </h3>

            <p className="mt-2 font-mono text-sm tabular-nums text-muted">
              {item.departure_local.replace('T', ' · ')}
              {' '}IST
            </p>

            <p className="mt-2 text-sm font-semibold text-warn">
              {item.reserved_seats}{' '}
              {item.reserved_seats === 1 ? 'seat' : 'seats'}
              {' '}requested
            </p>

            {item.status === 'Approved' && item.trip_id ? (
              <div className="mt-4 space-y-3">
                <p className="rounded-[14px] border border-accent bg-accent-soft p-3 text-sm font-bold text-accent">
                  Approved. This is now a scheduled trip you can book.
                  {item.my_seats > 0 &&
                    ` You asked for ${item.my_seats} ${
                      item.my_seats === 1 ? 'seat' : 'seats'
                    } — confirm by booking.`}
                </p>

                {onBookTrip && (
                  <button
                    type="button"
                    onClick={() =>
                      onBookTrip(
                        Number(item.trip_id),
                        item.departure_local.slice(0, 10)
                      )
                    }
                    className="min-h-11 rounded-[14px] bg-accent px-5 font-bold text-on-accent"
                  >
                    Book a seat
                  </button>
                )}
              </div>
            ) : item.my_seats > 0 ? (
              <p className="mt-4 rounded-[14px] border border-line bg-accent-soft p-3 text-sm font-bold text-accent">
                You reserved {item.my_seats}{' '}
                {item.my_seats === 1 ? 'seat' : 'seats'}
                {' '}on this request.
              </p>
            ) : item.status === 'Pending' ? (
              <div className="mt-4 flex items-end gap-3">
                <label className="w-24 text-xs font-semibold">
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
                    className="min-h-11 rounded-[14px] bg-accent px-5 font-bold text-on-accent disabled:opacity-50"
                >
                  Reserve on request
                </button>
              </div>
            ) : (
              <p className="mt-4 text-sm text-muted">
                This request is no longer open.
              </p>
            )}
          </article>
        ))}
      </div>

      {data?.length === 0 && (
        <div className="mt-5 rounded-2xl border border-dashed border-line bg-surface p-8 text-center">
          <p className="font-semibold">
            No upcoming requests yet
          </p>

          <p className="mt-2 text-sm text-muted">
            Create a request for a different trip time.
          </p>
        </div>
      )}
    </section>
  );
}
