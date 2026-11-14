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
    'mt-1 w-full rounded-lg border border-slate-600 bg-slate-900 px-3 py-2 text-white';

  return (
    <section className="mx-auto max-w-7xl px-4 py-10 text-white">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-teal-300">
          Community requests
        </p>

        <h2 className="mt-2 text-2xl font-black">
          Requested trips
        </h2>

        <p className="mt-2 text-sm text-slate-300">
          Join a request without paying. A request is not a
          confirmed bus booking.
        </p>
      </div>

      {create && (
        <form
          className="my-6 grid gap-4 rounded-2xl border border-slate-700 bg-slate-800 p-5 sm:grid-cols-2"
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
            className="rounded-xl bg-teal-200 px-4 py-3 font-bold text-slate-900 transition hover:bg-teal-300 disabled:opacity-50 sm:col-span-2"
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
          className="my-4 rounded-xl bg-slate-700 p-3 text-sm"
        >
          {message}
        </p>
      )}

      {error && (
        <p
          role="alert"
          className="my-4 text-sm text-red-300"
        >
          {error}
        </p>
      )}

      {loading && (
        <p className="my-4 text-sm text-slate-300">
          Loading requests…
        </p>
      )}

      <div className="mt-5 grid gap-4 md:grid-cols-2">
        {data?.map((item) => (
          <article
            key={item.id}
            id={'shared-request-' + item.id}
            className={`rounded-2xl border bg-slate-800 p-5 ${
              target === String(item.id)
                ? 'border-teal-300 ring-2 ring-teal-300'
                : 'border-slate-700'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold text-teal-200">
                REQUEST #{item.id}
              </p>

              <span className="rounded-full bg-slate-700 px-3 py-1 text-xs font-semibold text-slate-200">
                {item.status}
              </span>
            </div>

            <h3 className="mt-3 text-lg font-bold">
              {item.origin} → {item.destination}
            </h3>

            <p className="mt-2 text-sm text-slate-300">
              {item.departure_local.replace('T', ' · ')}
              {' '}IST
            </p>

            <p className="mt-2 text-sm font-semibold text-amber-300">
              {item.reserved_seats}{' '}
              {item.reserved_seats === 1 ? 'seat' : 'seats'}
              {' '}requested
            </p>

            {item.status === 'Approved' && item.trip_id ? (
              <div className="mt-4 space-y-3">
                <p className="rounded-lg bg-green-400/10 p-3 text-sm font-bold text-green-300">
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
                    className="rounded-lg bg-teal-200 px-4 py-2 font-bold text-slate-900 transition hover:bg-teal-300"
                  >
                    Book a seat
                  </button>
                )}
              </div>
            ) : item.my_seats > 0 ? (
              <p className="mt-4 rounded-lg bg-teal-400/10 p-3 text-sm font-bold text-teal-200">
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
                  className="rounded-lg bg-teal-200 px-4 py-2 font-bold text-slate-900 transition hover:bg-teal-300 disabled:opacity-50"
                >
                  Reserve on request
                </button>
              </div>
            ) : (
              <p className="mt-4 text-sm text-slate-400">
                This request is no longer open.
              </p>
            )}
          </article>
        ))}
      </div>

      {data?.length === 0 && (
        <div className="mt-5 rounded-2xl border border-dashed border-slate-700 bg-slate-800/60 p-8 text-center">
          <p className="font-semibold">
            No upcoming requests yet
          </p>

          <p className="mt-2 text-sm text-slate-400">
            Create a request for a different trip time.
          </p>
        </div>
      )}
    </section>
  );
}