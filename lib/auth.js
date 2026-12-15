import crypto from 'crypto';
import { cookies } from 'next/headers';
import { readJSONSafe, writeJSON } from './storage';

const COOKIE_NAME = 'pp_admin_session';
const DEFAULT_TTL_SECONDS = 60 * 60 * 8; // 8 hours

function getSecret() {
  return process.env.SESSION_SECRET || 'dev-only-change-this-session-secret-please';
}

export function getAdminEmail() {
  return process.env.ADMIN_EMAIL || 'admin@pearlpurse.com';
}

export async function isUsingDefaultCredentials() {
  if (!process.env.SESSION_SECRET || !process.env.ADMIN_EMAIL) return true;
  if (process.env.ADMIN_PASSWORD_HASH) return false;
  const settings = await readJSONSafe('settings.json', {});
  return !settings.adminPasswordHash;
}

function base64url(input) {
  return Buffer.from(input).toString('base64url');
}
function unbase64url(input) {
  return Buffer.from(input, 'base64url').toString('utf8');
}

function sign(payload) {
  return crypto.createHmac('sha256', getSecret()).update(payload).digest('base64url');
}

export function createSessionToken(email) {
  const exp = Math.floor(Date.now() / 1000) + DEFAULT_TTL_SECONDS;
  const payload = base64url(JSON.stringify({ email, exp }));
  const sig = sign(payload);
  return `${payload}.${sig}`;
}

export function verifySessionToken(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expected = sign(payload);
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const data = JSON.parse(unbase64url(payload));
    if (!data.email || !data.exp) return null;
    if (data.exp < Math.floor(Date.now() / 1000)) return null;
    return data;
  } catch {
    return null;
  }
}

export function hashPassword(password, salt) {
  const realSalt = salt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, realSalt, 64).toString('hex');
  return `scrypt:${realSalt}:${derived}`;
}

export function verifyPassword(password, storedHash) {
  if (!storedHash || typeof storedHash !== 'string') return false;
  const parts = storedHash.split(':');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, salt, expected] = parts;
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  const a = Buffer.from(expected, 'hex');
  const b = Buffer.from(derived, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export async function getConfiguredPasswordHash() {
  // Environment variable takes precedence (Vercel production).
  if (process.env.ADMIN_PASSWORD_HASH) return process.env.ADMIN_PASSWORD_HASH;
  // Otherwise use the hash persisted in GitHub settings.json.
  const settings = await readJSONSafe('settings.json', {});
  if (settings.adminPasswordHash) return settings.adminPasswordHash;
  // No password is hardcoded. Configure ADMIN_PASSWORD_HASH or change the password in admin.
  return null;
}

export async function setAdminPasswordHash(hash) {
  const settings = await readJSONSafe('settings.json', {});
  settings.adminPasswordHash = hash;
  await writeJSON('settings.json', settings, 'Change admin password');
}

export async function getSessionFromCookies() {
  try {
    const store = await cookies();
    const token = store.get(COOKIE_NAME)?.value;
    return verifySessionToken(token);
  } catch {
    return null;
  }
}

export async function setSessionCookie(token) {
  const store = await cookies();
  store.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.VERCEL === '1',
    path: '/',
    maxAge: DEFAULT_TTL_SECONDS,
  });
}

export async function clearSessionCookie() {
  const store = await cookies();
  store.set(COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.VERCEL === '1',
    path: '/',
    maxAge: 0,
  });
}

export async function requireAdmin() {
  const session = await getSessionFromCookies();
  if (!session) return null;
  // ensure email matches configured admin
  if (session.email.toLowerCase() !== getAdminEmail().toLowerCase()) return null;
  return session;
}

// Simple in-memory rate limiter (best-effort on serverless)
const attempts = new Map();
export function checkRateLimit(key, limit = 8, windowMs = 10 * 60 * 1000) {
  const now = Date.now();
  const entry = attempts.get(key) || { count: 0, reset: now + windowMs };
  if (now > entry.reset) {
    entry.count = 0;
    entry.reset = now + windowMs;
  }
  entry.count += 1;
  attempts.set(key, entry);
  return {
    allowed: entry.count <= limit,
    remaining: Math.max(0, limit - entry.count),
    resetInMs: Math.max(0, entry.reset - now),
  };
}
