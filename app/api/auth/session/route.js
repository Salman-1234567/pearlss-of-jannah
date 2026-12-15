import { json } from '@/lib/api-helpers';
import { getSessionFromCookies, requireAdmin, getAdminEmail, isUsingDefaultCredentials } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  const session = await getSessionFromCookies();
  const admin = await requireAdmin();
  return json({
    ok: true,
    authenticated: !!admin,
    email: admin ? getAdminEmail() : null,
    warning: (await isUsingDefaultCredentials()) ? 'Default credentials detected.' : null,
  });
}
