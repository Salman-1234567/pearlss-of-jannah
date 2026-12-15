import { json, error, requireAdminOrResponse, updateRecord, deleteRecord } from '@/lib/api-helpers';

export const dynamic = 'force-dynamic';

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
    const ok = await deleteRecord('categories.json', id, `Delete category ${id}`);
    if (!ok) return error('Category not found.', 404);
    return json({ ok: true });
  } catch {
    return error('Failed to delete category.', 500);
  }
}
