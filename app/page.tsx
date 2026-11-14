'use client';

import { useEffect, useState } from 'react';

import Header from '@/components/Header';
import Hero from '@/components/Hero';
import WeeklySchedule from '@/components/WeeklySchedule';
import UserDashboard from '@/components/UserDashboard';
import RequestBus from '@/components/RequestBus';
import PaymentModal from '@/components/PaymentModal';
import BoardingPass from '@/components/BoardingPass';
import AllSchedulesModal from '@/components/AllSchedulesModal';
import Profile from '@/components/Profile';
import Developers from '@/components/Developers';
import SharedRequests from '@/components/SharedRequests';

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

  useEffect(() => {
    const dateKey = () => new Intl.DateTimeFormat('en-CA', {timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
    let current = dateKey();
    const timer = window.setInterval(() => { const next = dateKey(); if (next !== current) { current = next; refresh(value => value + 1); } }, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const passenger = useResource<Passenger>('/api/passenger');
  const trips = useResource<Schedule[]>('/api/schedules', revision);

  const schedules = trips.data || [];

  const filtered = schedules.filter(
    (trip) =>
      trip.route_from.toLowerCase().includes(search.from) &&
      trip.route_to.toLowerCase().includes(search.to)
  );

  return (
    <div className="min-h-screen bg-[#dfe9ed] text-slate-950">
      <Header
        activeTab={tab}
        setActiveTab={setTab}
        user={passenger.data}
        onOpenAllSchedules={() => setOpen(true)}
      />

      <main>
        {passenger.error && (
          <p
            role="alert"
            className="bg-teal-100 p-3 text-center"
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
              <div className="bg-slate-900">
                <WeeklySchedule
                  schedules={filtered}
                  loading={trips.loading}
                  onSelectBus={select}
                />
              </div>
            )}
            <div className="bg-slate-900">
              <SharedRequests />
            </div>
          </>
        )}

        {/* My Bookings */}
        {tab === 'dashboard' && (
          <UserDashboard user={passenger.data} />
        )}

        {/* Trip Requests */}
        {tab === 'requests' && (
  <div className="bg-slate-900">
    <SharedRequests create />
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
