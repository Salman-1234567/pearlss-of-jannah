import { json, error, requireAdminOrResponse } from '@/lib/api-helpers';
import { listMedia, uploadFile, deleteFile, isGitHubStorage } from '@/lib/storage';

export const dynamic = 'force-dynamic';

const ALLOWED_FOLDERS = ['products', 'categories', 'banners', 'site'];
const ALLOWED_EXT = ['png', 'jpg', 'jpeg', 'webp', 'gif'];
const MAX_BASE64_BYTES = 2 * 1024 * 1024; // ~2MB committed image

function publicPathFor(repoPath) {
  return `/${String(repoPath || '').replace(/^public\//, '').replace(/\\/g, '/')}`;
}

export async function GET(req) {
  try {
    const { response } = await requireAdminOrResponse();
    if (response) return response;
    const { searchParams } = new URL(req.url);
    const folder = ALLOWED_FOLDERS.includes(searchParams.get('folder')) ? searchParams.get('folder') : 'products';
    const files = (await listMedia(`public/uploads/${folder}`)).map((file) => ({
      ...file,
      folder,
      publicPath: publicPathFor(file.path),
    }));
    return json({ ok: true, folder, mode: isGitHubStorage() ? 'github' : 'local', files });
  } catch (e) {
    return error('Failed to load media library.', 500);
  }
}

export async function POST(req) {
  try {
    const { response } = await requireAdminOrResponse();
    if (response) return response;
    const body = await req.json().catch(() => ({}));
    const folder = String(body.folder || 'products');
    if (!ALLOWED_FOLDERS.includes(folder)) return error('Invalid upload folder.');

    const fileName = String(body.fileName || '').trim();
    const ext = fileName.split('.').pop()?.toLowerCase();
    if (!fileName || !ALLOWED_EXT.includes(ext)) return error('Only PNG, JPG, JPEG, WEBP and GIF images are allowed.');
    if (fileName.includes('..') || fileName.includes('/') || fileName.includes('\\')) return error('Invalid file name.');

    const content = String(body.content || '');
    if (!content) return error('No file content provided.');
    if (content.length > MAX_BASE64_BYTES * 1.34) return error('Image is too large. Maximum size is 2MB.');

    const safeName = fileName.replace(/[^a-zA-Z0-9._-]/g, '-').toLowerCase();
    const repoPath = `public/uploads/${folder}/${Date.now()}-${safeName}`;
    const result = await uploadFile(repoPath, content, `Upload image ${safeName}`);
    return json({
      ok: true,
      file: {
        path: repoPath,
        publicPath: publicPathFor(repoPath),
        url: result.url,
        name: safeName,
      },
    }, 201);
  } catch (e) {
    return error('Upload failed: ' + (e.message || 'Unknown error'), 500);
  }
}

export async function DELETE(req) {
  try {
    const { response } = await requireAdminOrResponse();
    if (response) return response;
    const body = await req.json().catch(() => ({}));
    const path = String(body.path || '');
    if (!path.startsWith('public/uploads/')) return error('Invalid file path.');
    const ok = await deleteFile(path, `Delete image ${path}`);
    return json({ ok: true, deleted: !!ok.deleted });
  } catch (e) {
    return error('Delete failed: ' + (e.message || 'Unknown error'), 500);
  }
}

