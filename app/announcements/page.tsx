import Link from 'next/link';
import Announcements from '@/components/Announcements';

export default function AnnouncementsPage() {
  return <div className="min-h-screen bg-background">
    <nav className="border-b border-line bg-surface px-6 py-4 text-accent"><Link href="/">← Back to InstiBus</Link></nav>
    <Announcements />
  </div>;
}
