import 'server-only';
import pool from '@/lib/db';
import { getUserId } from '@/lib/session';
import { AdminError } from './validation';
import type { AdminIdentity } from '@/types/admin';

export async function findAdmin(userId: number): Promise<AdminIdentity | null> {
  const { rows: [setup] } = await pool.query("SELECT to_regclass('transit.admin_users') IS NOT NULL AS installed");
  if (!setup?.installed) return null;
  const { rows: [admin] } = await pool.query(
    `SELECT u.user_id, u.user_name, u.email FROM transit.admin_users a
     JOIN public."User" u USING (user_id) WHERE a.user_id = $1`, [userId]);
  return admin ? { user_id: Number(admin.user_id), user_name: String(admin.user_name), email: String(admin.email) } : null;
}

export async function requireAdmin(): Promise<AdminIdentity> {
  const userId = await getUserId();
  if (!userId) throw new AdminError('Please sign in.', 401);
  const admin = await findAdmin(userId);
  if (!admin) throw new AdminError('Admin access required.', 403);
  return admin;
}

export function adminFailure(error: unknown): Response {
  if (error instanceof AdminError) return Response.json({ error: error.message }, { status: error.status, headers: { 'Cache-Control': 'no-store' } });
  const code = error && typeof error === 'object' && 'code' in error ? String(error.code) : '';
  const message = code === '23503' ? 'This record is in use, or a selected related record does not exist.' :
    code === '23505' ? 'Those unique details are already in use.' :
    code === '23514' ? 'This change violates a database rule. The current schema may require one seat to remain.' :
    code === '42P01' ? 'Admin setup is incomplete. Apply database/admin.sql.' : 'Could not complete the admin operation.';
  console.error('Admin operation failed:', code || 'unknown');
  return Response.json({ error: message }, { status: code.startsWith('23') ? 409 : 503, headers: { 'Cache-Control': 'no-store' } });
}
