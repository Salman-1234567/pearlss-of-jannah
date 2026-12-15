import { json, error, requireAdminOrResponse, getObject } from '@/lib/api-helpers';
import { writeJSON } from '@/lib/storage';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const { response } = await requireAdminOrResponse();
    if (response) return response;
    const settings = await getObject('settings.json');
    return json({ ok: true, settings });
  } catch {
    return error('Failed to load settings.', 500);
  }
}

export async function PUT(req) {
  try {
    const { response } = await requireAdminOrResponse();
    if (response) return response;
    const body = await req.json().catch(() => ({}));
    if (!body || typeof body !== 'object' || Array.isArray(body)) return error('Invalid payload.');
    await writeJSON('settings.json', body, 'Update website settings');
    return json({ ok: true, settings: body });
  } catch {
    return error('Failed to update settings.', 500);
  }
}

