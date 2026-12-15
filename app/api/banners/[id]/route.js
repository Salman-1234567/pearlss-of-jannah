import { json, error, requireAdminOrResponse, updateRecord, deleteRecord } from '@/lib/api-helpers';

export const dynamic = 'force-dynamic';

export async function PUT(req, { params }) {
  try {
    const { response } = await requireAdminOrResponse();
    if (response) return response;
    const body = await req.json().catch(() => ({}));
    const { id } = await params;
    const updated = await updateRecord('banners.json', id, body, `Update banner ${id}`);
    if (!updated) return error('Banner not found.', 404);
    return json({ ok: true, banner: updated });
  } catch {
    return error('Failed to update banner.', 500);
  }
}

export async function DELETE(req, { params }) {
  try {
    const { response } = await requireAdminOrResponse();
    if (response) return response;
    const { id } = await params;
    const ok = await deleteRecord('banners.json', id, `Delete banner ${id}`);
    if (!ok) return error('Banner not found.', 404);
    return json({ ok: true });
  } catch {
    return error('Failed to delete banner.', 500);
  }
}
