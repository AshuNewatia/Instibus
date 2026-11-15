'use client';

import { useEffect, useState } from 'react';

import Header from '@/components/Header';
import Hero from '@/components/Hero';
import WeeklySchedule from '@/components/WeeklySchedule';
import UserDashboard from '@/components/UserDashboard';
import PaymentModal from '@/components/PaymentModal';
import BoardingPass from '@/components/BoardingPass';
import AllSchedulesModal from '@/components/AllSchedulesModal';
import Profile from '@/components/Profile';
import Developers from '@/components/Developers';
import SharedRequests from '@/components/SharedRequests';
import Announcements from '@/components/Announcements';

import { useResource } from '@/lib/useResource';
import type { BookingConfirmation, Passenger, PassengerTab, Schedule } from '@/types/transit';

export default function Home() {
  const [tab, setTab] = useState<PassengerTab>('book');

  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  const [search, setSearch] = useState({
    from: '',
    to: '',
  });

  const [selected, select] = useState<Schedule | null>(null);
  const [pass, setPass] = useState<BookingConfirmation | null>(null);
  const [open, setOpen] = useState(false);
  const [revision, refresh] = useState(0);
  // A trip the user was sent to from Requested trips; opened once the trip list has reloaded.
  const [pendingBook, setPendingBook] = useState<{ id: number; date: string } | null>(null);
  const [bookNotice, setBookNotice] = useState('');

  useEffect(() => {
    const update = () => refresh(value => value + 1);
    window.addEventListener('instibus:seats-changed', update);
    return () => window.removeEventListener('instibus:seats-changed', update);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const params = new URLSearchParams(window.location.search);
      const id = Number(params.get('trip'));
      const date = params.get('date');
      if (Number.isSafeInteger(id) && id > 0 && date && /^\d{4}-\d{2}-\d{2}$/.test(date)) {
        setPendingBook({ id, date });
        window.history.replaceState(null, '', '/');
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const dateKey = () => new Intl.DateTimeFormat('en-CA', {timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
    let current = dateKey();
    const timer = window.setInterval(() => { const next = dateKey(); if (next !== current) { current = next; refresh(value => value + 1); } }, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const passenger = useResource<Passenger>('/api/passenger');
  const trips = useResource<Schedule[]>('/api/schedules', revision);

  const schedules = trips.data || [];

  function bookTrip(id: number, date: string) {
    setBookNotice('');
    setTab('book');
    setPendingBook({ id, date });
    refresh((value) => value + 1); // make sure a just-approved trip is in the list
  }

  useEffect(() => {
    if (!pendingBook || trips.loading) return;
    const match = (trips.data || []).find(
      (trip) => trip.id === pendingBook.id && trip.travel_date === pendingBook.date
    );
    const timer = window.setTimeout(() => {
      if (match) select(match);
      else setBookNotice('That trip is not open for booking yet. Trips open for booking 7 days ahead.');
      setPendingBook(null);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [pendingBook, trips.loading, trips.data]);

  const filtered = schedules.filter(
    (trip) =>
      trip.route_from.toLowerCase().includes(search.from) &&
      trip.route_to.toLowerCase().includes(search.to)
  );

  return (
    <div className="min-h-screen bg-background text-ink">
      <Header
        activeTab={tab}
        setActiveTab={setTab}
        user={passenger.data}
        onOpenAllSchedules={() => setOpen(true)}
      />

      <main>
        {tab === 'announcements' && <Announcements />}
        {passenger.error && (
          <p
            role="alert"
            className="bg-danger-surface p-3 text-center text-danger"
          >
            {passenger.error}
          </p>
        )}

        {/* Book Trip */}
        {tab === 'book' && (
          <>
            <Hero
              schedules={schedules}
              searchFrom={from}
              setSearchFrom={setFrom}
              searchTo={to}
              setSearchTo={setTo}
              onSearch={() =>
                setSearch({
                  from: from.trim().toLowerCase(),
                  to: to.trim().toLowerCase(),
                })
              }
            />

            {trips.error ? (
              <p
                role="alert"
                className="py-8 text-center"
              >
                {trips.error}{' '}

                <button
                  className="underline"
                  onClick={() => refresh((value) => value + 1)}
                >
                  Retry
                </button>
              </p>
            ) : (
              <div className="bg-background">
                <WeeklySchedule
                  schedules={filtered}
                  loading={trips.loading}
                  onSelectBus={select}
                />
              </div>
            )}
            {bookNotice && (
              <p role="status" className="bg-warn-surface p-3 text-center text-sm text-warn">{bookNotice}</p>
            )}
            <div className="bg-background">
              <SharedRequests onBookTrip={bookTrip} />
            </div>
          </>
        )}

        {/* My Bookings */}
        {tab === 'dashboard' && (
          <UserDashboard
            user={passenger.data}
            refreshKey={revision}
            onPaySeat={select}
            onChanged={() => refresh((value) => value + 1)}
          />
        )}

        {/* Trip Requests */}
        {tab === 'requests' && (
  <div className="bg-background">
    <SharedRequests create onBookTrip={bookTrip} />
  </div>
)}
        {/* Profile */}
        {tab === 'profile' && (
          <Profile
            user={passenger.data}
            loading={passenger.loading}
            error={passenger.error}
            onNavigate={setTab}
          />
        )}

        
      </main>


      <Developers />

      {/* All schedules modal */}
      <AllSchedulesModal
        isOpen={open}
        onClose={() => setOpen(false)}
        schedules={schedules}
        loading={trips.loading}
        error={trips.error}
        onSelectBus={(bus) => {
          setOpen(false);
          select(bus);
        }}
      />

      {/* Reservation modal */}
      {selected && (
        <PaymentModal
          bus={selected}
          user={passenger.data}
          onClose={() => select(null)}
          onWaitlisted={() => { select(null); setTab('dashboard'); refresh(value => value + 1); }}
          onSuccess={(ticket) => {
            window.dispatchEvent(new Event('instibus:seats-changed'));
            select(null);
            setPass(ticket);
            refresh((value) => value + 1);
          }}
        />
      )}

      {/* Boarding pass */}
      {pass && (
        <BoardingPass
          bookingData={pass}
          onClose={() => setPass(null)}
        />
      )}
    </div>
  );
}
