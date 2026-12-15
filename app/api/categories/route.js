import { json, error, requireAdminOrResponse, getCollection, createRecord, asNumber, slugify } from '@/lib/api-helpers';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    let categories = await getCollection('categories.json');
    const { session } = await requireAdminOrResponse();
    if (!session) categories = categories.filter((c) => c.enabled !== false);
    categories.sort((a, b) => asNumber(a.displayOrder, 99) - asNumber(b.displayOrder, 99));
    return json({ ok: true, categories });
  } catch {
    return error('Failed to load categories.', 500);
  }
}

export async function POST(req) {
  try {
    const { response } = await requireAdminOrResponse();
    if (response) return response;
    const body = await req.json().catch(() => ({}));
    if (!body.name || !String(body.name).trim()) return error('Category name is required.');

    const category = await createRecord('categories.json', {
      name: String(body.name).trim(),
      slug: body.slug ? slugify(body.slug) : slugify(body.name),
      description: String(body.description || '').trim(),
      image: String(body.image || '').trim(),
      enabled: body.enabled !== false,
      displayOrder: Math.max(0, Math.floor(asNumber(body.displayOrder, 99))),
      seoTitle: String(body.seoTitle || '').trim(),
      seoDescription: String(body.seoDescription || '').trim(),
    }, 'cat', 'Create category');
    return json({ ok: true, category }, 201);
  } catch {
    return error('Failed to create category.', 500);
  }
}

