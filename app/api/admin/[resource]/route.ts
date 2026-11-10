import pool from '@/lib/db';
import { adminFailure, requireAdmin } from '@/lib/admin/auth';
import { isAdminResource } from '@/lib/admin/resources';
import { AdminError, readAdminWrite } from '@/lib/admin/validation';
import { mutateSection, readSection, readSummary } from '@/lib/admin/service';

export const runtime = 'nodejs';
type Context = { params: Promise<{ resource: string }> };

export async function GET(request: Request, context: Context) {
  try {
    await requireAdmin();
    const { resource } = await context.params;
    if (resource !== 'summary' && !isAdminResource(resource)) throw new AdminError('Unknown admin section.', 404);
    const data = resource === 'summary' ? await readSummary(pool) :
      await readSection(pool, resource, Number(new URL(request.url).searchParams.get('page') || 1));
    return Response.json(data, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) { return adminFailure(error); }
}

export async function POST(request: Request, context: Context) {
  try {
    const admin = await requireAdmin();
    const { resource } = await context.params;
    if (!isAdminResource(resource)) throw new AdminError('Unknown admin section.', 404);
    const body = await readAdminWrite(request);
    const data = await mutateSection(pool, admin.user_id, resource, body);
    return Response.json(data, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) { return adminFailure(error); }
}
