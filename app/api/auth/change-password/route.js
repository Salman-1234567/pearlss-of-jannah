import { json, error, requireAdminOrResponse } from '@/lib/api-helpers';
import { hashPassword, setAdminPasswordHash } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function POST(req) {
  try {
    const { response } = await requireAdminOrResponse();
    if (response) return response;

    const body = await req.json().catch(() => ({}));
    const next = String(body.newPassword || '');
    if (next.length < 8) return error('Password must be at least 8 characters.');

    if (process.env.ADMIN_PASSWORD_HASH) {
      return error('ADMIN_PASSWORD_HASH is set in the environment. Update ADMIN_PASSWORD_HASH on Vercel to change the password.');
    }

    await setAdminPasswordHash(hashPassword(next));
    return json({ ok: true, message: 'Admin password updated.' });
  } catch {
    return error('Failed to change password.', 500);
  }
}
