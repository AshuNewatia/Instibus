import Link from 'next/link';
import { redirect } from 'next/navigation';
import { requireAdmin } from '@/lib/admin/auth';
import { AdminError } from '@/lib/admin/validation';
import AdminPortal from '@/components/admin/AdminPortal';
import type { AdminIdentity } from '@/types/admin';

export const metadata = { title: 'Admin | InstiBus Transit', robots: { index: false, follow: false } };
export default async function AdminPage() {
  let admin: AdminIdentity | undefined;
  let failure: unknown;
  try { admin = await requireAdmin(); } catch (error) { failure = error; }
  if (failure instanceof AdminError && failure.status === 401) redirect('/login');
  if (!admin) return <main className="mx-auto max-w-xl rounded-2xl border border-line bg-surface p-6 text-ink sm:my-10 sm:p-8">
    <h1 className="font-heading text-2xl font-bold">{failure instanceof AdminError ? 'Admin access required' : 'Admin temporarily unavailable'}</h1>
    <p className="mt-4 text-base text-muted">{failure instanceof AdminError ? 'Your Google account must be granted admin access in the database. There is no public admin registration.' : 'Check the database connection and admin setup.'}</p>
    <Link href="/" className="mt-6 inline-block font-bold text-accent underline">Back to passenger site</Link>
  </main>;
  return <AdminPortal admin={admin} />;
}
