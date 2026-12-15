import { json, error, requireAdminOrResponse, getObject } from '@/lib/api-helpers';
import { writeJSON } from '@/lib/storage';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    return json({ ok: true, navigation: await getObject('navigation.json') });
  } catch {
    return error('Failed to load navigation.', 500);
  }
}

export async function PUT(req) {
  try {
    const { response } = await requireAdminOrResponse();
    if (response) return response;
    const body = await req.json().catch(() => ({}));
    await writeJSON('navigation.json', body, 'Update navigation');
    return json({ ok: true, navigation: body });
  } catch {
    return error('Failed to update navigation.', 500);
  }
}

