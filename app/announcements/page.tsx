import Link from 'next/link';
import Announcements from '@/components/Announcements';

export default function AnnouncementsPage() {
  return <div className="min-h-screen bg-slate-900">
    <nav className="border-b border-slate-700 px-6 py-4 text-teal-200"><Link href="/">← Back to InstiBus</Link></nav>
    <Announcements />
  </div>;
}
