'use client';
import { useState } from 'react';
import Header from '@/components/Header';
import Hero from '@/components/Hero';
import WeeklySchedule from '@/components/WeeklySchedule';
import UserDashboard from '@/components/UserDashboard';
import RequestBus from '@/components/RequestBus';
import PaymentModal from '@/components/PaymentModal';
import BoardingPass from '@/components/BoardingPass';
import AllSchedulesModal from '@/components/AllSchedulesModal';
import ProjectData from '@/components/ProjectData';
import { useResource } from '@/lib/useResource';

export default function Home() {
  const [tab, setTab] = useState('book');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [search, setSearch] = useState({ from: '', to: '' });
  const [selected, select] = useState(null);
  const [pass, setPass] = useState(null);
  const [open, setOpen] = useState(false);
  const [revision, refresh] = useState(0);
  const passenger = useResource('/api/passenger');
  const trips = useResource('/api/schedules', revision);
  const schedules = trips.data || [];
  const filtered = schedules.filter(trip =>
    trip.route_from.toLowerCase().includes(search.from) && trip.route_to.toLowerCase().includes(search.to));
  return (
    <div className="min-h-screen bg-[#fffdf5] text-slate-950">
      <Header activeTab={tab} setActiveTab={setTab} user={passenger.data} onOpenAllSchedules={() => setOpen(true)} />
      <main className="pb-16">
        {passenger.error && <p role="alert" className="p-3 text-center bg-yellow-100">{passenger.error}</p>}
        {tab === 'book' && <>
          <Hero searchFrom={from} setSearchFrom={setFrom} searchTo={to} setSearchTo={setTo}
            onSearch={() => setSearch({ from: from.trim().toLowerCase(), to: to.trim().toLowerCase() })} />
          {trips.error ? <p role="alert" className="py-8 text-center">{trips.error} <button className="underline" onClick={() => refresh(n => n + 1)}>Retry</button></p> :
            <WeeklySchedule schedules={filtered} loading={trips.loading} onSelectBus={select} />}
        </>}
        {tab === 'dashboard' && <UserDashboard user={passenger.data} />}
        {tab === 'requests' && <RequestBus schedules={schedules} user={passenger.data} schedulesError={trips.error} />}
        {tab === 'data' && <ProjectData />}
      </main>
      <AllSchedulesModal isOpen={open} onClose={() => setOpen(false)} schedules={schedules}
        loading={trips.loading} error={trips.error} onSelectBus={bus => { setOpen(false); select(bus); }} />
      {selected && <PaymentModal bus={selected} user={passenger.data} onClose={() => select(null)}
        onSuccess={ticket => { select(null); setPass(ticket); refresh(n => n + 1); }} />}
      {pass && <BoardingPass bookingData={pass} onClose={() => setPass(null)} />}
    </div>
  );
}
