import { NextRequest } from 'next/server';
import { json, error } from '@/lib/api-helpers';
import {
  checkRateLimit,
  getSessionFromCookies,
  getAdminEmail,
  getConfiguredPasswordHash,
  createSessionToken,
  setSessionCookie,
  verifyPassword,
  isUsingDefaultCredentials,
} from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function POST(req) {
  try {
    const existing = await getSessionFromCookies();
    if (existing) return json({ ok: true, alreadyAuthenticated: true });

    const body = await req.json().catch(() => ({}));
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');

    if (!email || !password) {
      return error('Email and password are required.', 400);
    }

    const rate = checkRateLimit(`login:${email}`, 8, 10 * 60 * 1000);
    if (!rate.allowed) {
      return error('Too many login attempts. Please try again later.', 429);
    }

    const adminEmail = getAdminEmail().toLowerCase();
    if (email !== adminEmail) {
      return error('Invalid email or password.', 401);
    }

    const storedHash = await getConfiguredPasswordHash();
    if (!storedHash) {
      return error('Admin password is not configured. Set ADMIN_PASSWORD_HASH or use the admin password change flow.', 500);
    }
    const valid = verifyPassword(password, storedHash);
    if (!valid) {
      return error('Invalid email or password.', 401);
    }

    await setSessionCookie(createSessionToken(getAdminEmail()));
    return json({
      ok: true,
      warning: (await isUsingDefaultCredentials()) ? 'Default credentials detected. Set ADMIN_EMAIL, ADMIN_PASSWORD_HASH and SESSION_SECRET on Vercel.' : null,
    });
  } catch (e) {
    return error('Login failed. Please try again.', 500);
  }
}
