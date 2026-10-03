'use client';

import { useState, useEffect, useCallback } from 'react';
import Header from '@/components/Header';
import Hero from '@/components/Hero';
import ScheduleList from '@/components/ScheduleList';
import UserDashboard from '@/components/UserDashboard';
import RequestBus from '@/components/RequestBus';
import PaymentModal from '@/components/PaymentModal';
import BoardingPass from '@/components/BoardingPass';
import AllSchedulesModal from '@/components/AllSchedulesModal';

export default function Home() {
  const [activeTab, setActiveTab] = useState('book');

  // Search and schedule state
  const [searchFrom, setSearchFrom] = useState('');
  const [searchTo, setSearchTo] = useState('');
  const [schedules, setSchedules] = useState([]);
  const [loading, setLoading] = useState(true);

  // Booking and modal state
  const [selectedBus, setSelectedBus] = useState(null);
  const [confirmedBooking, setConfirmedBooking] = useState(null);
  const [allSchedulesOpen, setAllSchedulesOpen] = useState(false);

  // Mock user session mapping to the 'User' entity
  const currentUser = { user_name: 'Ashu', email: 'student@institute.edu' };

  const fetchSchedules = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (searchFrom) params.append('from', searchFrom);
      if (searchTo) params.append('to', searchTo);

      const res = await fetch(`/api/schedules?${params.toString()}`);
      const data = await res.json();
      setSchedules(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Error fetching schedules:', err);
    } finally {
      setLoading(false);
    }
  }, [searchFrom, searchTo]);

  useEffect(() => {
    fetchSchedules();
  }, [fetchSchedules]);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        user={currentUser}
        onOpenAllSchedules={() => setAllSchedulesOpen(true)}
      />

      <main className="flex-1 pb-16">
        {activeTab === 'book' && (
          <>
            <Hero
              searchFrom={searchFrom}
              setSearchFrom={setSearchFrom}
              searchTo={searchTo}
              setSearchTo={setSearchTo}
              onSearch={fetchSchedules}
            />
            <ScheduleList
              schedules={schedules}
              loading={loading}
              onSelectBus={(bus) => setSelectedBus(bus)}
            />
          </>
        )}

        {activeTab === 'dashboard' && (
          <UserDashboard user={currentUser} />
        )}

        {activeTab === 'requests' && (
          <RequestBus user={currentUser} />
        )}
      </main>

      {/* Booking / Payment Modal */}
      {selectedBus && (
        <PaymentModal
          bus={selectedBus}
          onClose={() => setSelectedBus(null)}
          onSuccess={(data) => {
            setSelectedBus(null);
            setConfirmedBooking(data);
            fetchSchedules();
          }}
        />
      )}

      {/* Confirmed Boarding Pass */}
      {confirmedBooking && (
        <BoardingPass
          bookingData={confirmedBooking}
          onClose={() => setConfirmedBooking(null)}
        />
      )}

      {/* All Schedules Modal */}
      <AllSchedulesModal
        isOpen={allSchedulesOpen}
        onClose={() => setAllSchedulesOpen(false)}
      />
    </div>
  );
}