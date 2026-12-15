import { json, error, requireAdminOrResponse, getObject } from '@/lib/api-helpers';
import { writeJSON } from '@/lib/storage';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const homepage = await getObject('homepage.json');
    return json({ ok: true, homepage });
  } catch {
    return error('Failed to load homepage settings.', 500);
  }
}

export async function PUT(req) {
  try {
    const { response } = await requireAdminOrResponse();
    if (response) return response;
    const body = await req.json().catch(() => ({}));
    if (!body || typeof body !== 'object' || Array.isArray(body)) return error('Invalid payload.');
    await writeJSON('homepage.json', body, 'Update homepage content');
    return json({ ok: true, homepage: body });
  } catch {
    return error('Failed to update homepage.', 500);
  }
}

