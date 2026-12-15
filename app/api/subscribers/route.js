import { json, error, requireAdminOrResponse, getCollection } from '@/lib/api-helpers';
import { readJSON, writeJSON } from '@/lib/storage';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const { response } = await requireAdminOrResponse();
    if (response) return response;
    const subscribers = await getCollection('subscribers.json');
    return json({ ok: true, subscribers });
  } catch {
    return error('Failed to load subscribers.', 500);
  }
}

export async function POST(req) {
  try {
    const body = await req.json().catch(() => ({}));
    const email = String(body.email || '').trim().toLowerCase();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return error('Please enter a valid email address.');
    }
    const list = await readJSON('subscribers.json');
    const subscribers = Array.isArray(list) ? list : [];
    if (subscribers.some((s) => String(s.email).toLowerCase() === email)) {
      return json({ ok: true, duplicate: true });
    }
    subscribers.push({ email, subscribedAt: new Date().toISOString() });
    await writeJSON('subscribers.json', subscribers, 'New newsletter subscriber');
    return json({ ok: true }, 201);
  } catch {
    return error('Failed to subscribe.', 500);
  }
}

