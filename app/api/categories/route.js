import { json, error, requireAdminOrResponse, getCollection, createRecord, asNumber, slugify } from '@/lib/api-helpers';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    let categories = await getCollection('categories.json');
    // Diagnostic: categories load attempt
    console.log('[CATEGORIES GET] count=%s'.replace(/\n/g, '', categories ? categories.length : 0));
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

    // Unique slug validation
    const categories = await getCollection('categories.json');
    const slug = body.slug ? slugify(body.slug) : slugify(body.name);
    const existingCategory = categories.find((c) => String(c.slug) === slug || String(c.name).toLowerCase() === String(body.name).toLowerCase());
    if (existingCategory) return error(`A category with name "${existingCategory.name}" or slug "${existingCategory.slug}" already exists.`);

    const newCategory = await createRecord('categories.json', {
      name: String(body.name).trim(),
      slug,
      description: String(body.description || '').trim(),
      image: String(body.image || '').trim(),
      enabled: body.enabled !== false,
      displayOrder: Math.max(0, Math.floor(asNumber(body.displayOrder, 99))),
      seoTitle: String(body.seoTitle || '').trim(),
      seoDescription: String(body.seoDescription || '').trim(),
    }, 'cat', 'Create category');

    // Diagnostic: category created successfully
    console.log('[CATEGORIES POST] created slug=%s name=%s'.replace(/\n/g, '', slug, newCategory.name));

    return json({ ok: true, category: newCategory }, 201);
  } catch (e) {
    // Diagnostic: category creation failed
    console.log('[CATEGORIES POST] failed: %s'.replace(/\n/g, '', (e.message || '').slice(0, 100)));
    return error('Failed to create category.', 500);
  }
}

export async function PUT(req, { params }) {
  try {
    const { response } = await requireAdminOrResponse();
    if (response) return response;
    const body = await req.json().catch(() => ({}));
    const allowed = ['name', 'slug', 'description', 'image', 'enabled', 'displayOrder', 'seoTitle', 'seoDescription'];
    const patch = {};
    allowed.forEach((k) => { if (k in body) patch[k] = body[k]; });
    if ('displayOrder' in patch) patch.displayOrder = Math.max(0, Math.floor(Number(patch.displayOrder || 0)));
    const { id } = await params;
    // Prevent changing slug to one that already exists
    if (patch.slug) {
      const categories = await getCollection('categories.json');
      const conflicting = categories.find((c) => String(c.slug) === patch.slug && c.id !== id);
      if (conflicting) return error(`A category with slug "${patch.slug}" already exists.`);
    }
    const updated = await updateRecord('categories.json', id, patch, `Update category ${id}`);
    if (!updated) return error('Category not found.', 404);
    return json({ ok: true, category: updated });
  } catch {
    return error('Failed to update category.', 500);
  }
}

export async function DELETE(req, { params }) {
  try {
    const { response } = await requireAdminOrResponse();
    if (response) return response;
    const { id } = await params;
    // Check for product references before deleting
    const products = await getCollection('products.json');
    const referencedByProduct = products.some((p) => String(p.category) === id || String(p.categoryLabel) === id);
    if (referencedByProduct) return error('Cannot delete category: products are assigned to this category. Reassign or delete those products first.', 400);
    const ok = await deleteRecord('categories.json', id, `Delete category ${id}`);
    if (!ok) return error('Category not found.', 404);
    return json({ ok: true });
  } catch {
    return error('Failed to delete category.', 500);
  }
}