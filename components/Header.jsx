'use client';
import { Bus, UserCircle, Route, Ticket, CalendarCheck } from 'lucide-react';

export default function Header({ activeTab, setActiveTab, user, onOpenAllSchedules }) {
  const navItems = [
    { id: 'book', label: 'Book Trip', icon: Route },
    { id: 'dashboard', label: 'My Bookings', icon: Ticket },
    { id: 'requests', label: 'Trip Requests', icon: Bus },
  ];

  return (
    <header className="border-b bg-white/80 backdrop-blur sticky top-0 z-40">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <div className="bg-brand-600 text-white p-2 rounded-lg">
            <Bus className="w-5 h-5" />
          </div>
          <span className="font-bold text-xl tracking-tight text-slate-800">
            InstiBus <span className="text-brand-600">Transit</span>
          </span>
        </div>
        
        <nav className="hidden md:flex space-x-2 bg-slate-100 p-1 rounded-lg border">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`flex items-center space-x-2 px-4 py-1.5 rounded-md text-sm font-medium transition ${
                activeTab === item.id 
                  ? 'bg-white shadow-sm text-brand-600' 
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
              }`}
            >
              <item.icon className="w-4 h-4" />
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="flex items-center space-x-4">
          <button
            onClick={onOpenAllSchedules}
            className="hidden sm:flex items-center space-x-1.5 text-sm font-medium text-slate-600 hover:text-brand-600 transition"
          >
            <CalendarCheck className="w-4 h-4" />
            <span>Timetable</span>
          </button>
          <div className="flex items-center space-x-1.5 text-sm font-semibold text-slate-700 bg-slate-100 px-3 py-1.5 rounded-lg border">
            <UserCircle className="w-4 h-4 text-brand-600" />
            <span>{user?.user_name}</span>
          </div>
        </div>
      </div>
    </header>
  );
}