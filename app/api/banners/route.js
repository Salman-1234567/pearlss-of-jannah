import { json, error, requireAdminOrResponse, getCollection, createRecord, asNumber } from '@/lib/api-helpers';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    let banners = await getCollection('banners.json');
    const { session } = await requireAdminOrResponse();
    if (!session) banners = banners.filter((b) => b.enabled !== false);
    banners.sort((a, b) => asNumber(a.displayOrder, 99) - asNumber(b.displayOrder, 99));
    return json({ ok: true, banners });
  } catch {
    return error('Failed to load banners.', 500);
  }
}

export async function POST(req) {
  try {
    const { response } = await requireAdminOrResponse();
    if (response) return response;
    const body = await req.json().catch(() => ({}));
    const banner = await createRecord('banners.json', {
      name: String(body.name || 'Banner').trim(),
      location: String(body.location || 'homepage-middle').trim(),
      heading: String(body.heading || '').trim(),
      text: String(body.text || '').trim(),
      image: String(body.image || '').trim(),
      buttonText: String(body.buttonText || '').trim(),
      buttonLink: String(body.buttonLink || '').trim(),
      enabled: body.enabled !== false,
      displayOrder: Math.max(0, Math.floor(asNumber(body.displayOrder, 99))),
    }, 'banner', 'Create banner');
    return json({ ok: true, banner }, 201);
  } catch {
    return error('Failed to create banner.', 500);
  }
}

