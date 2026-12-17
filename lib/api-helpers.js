import { NextResponse } from 'next/server';
import { requireAdmin } from './auth';
import { readJSON, writeJSON } from './storage';

export function json(data, status = 200) {
  return NextResponse.json(data, { status });
}

export function error(message, status = 400) {
  return json({ ok: false, error: message }, status);
}

export async function requireAdminOrResponse() {
  const session = await requireAdmin();
  if (!session) return { session: null, response: error('Unauthorized', 401) };
  return { session, response: null };
}

export async function getCollection(file) {
  try {
    const data = await readJSON(file);
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

export async function getObject(file) {
  try {
    const data = await readJSON(file);
    return data || {};
  } catch {
    return {};
  }
}

export function makeId(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function slugify(str) {
  return String(str || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export async function createRecord(file, payload, prefix, message) {
  const records = await getCollection(file);
  const now = new Date().toISOString();
  const record = {
    ...payload,
    id: payload.id || makeId(prefix),
    createdAt: now,
    updatedAt: now,
  };
  records.push(record);
  await writeJSON(file, records, message || `Create record in ${file}`);
  return record;
}

export async function updateRecord(file, id, payload, message) {
  const records = await getCollection(file);
  const idx = records.findIndex((r) => String(r.id) === String(id));
  if (idx === -1) return null;
  records[idx] = {
    ...records[idx],
    ...payload,
    id: records[idx].id,
    createdAt: records[idx].createdAt,
    updatedAt: new Date().toISOString(),
  };
  await writeJSON(file, records, message || `Update record in ${file}`);
  return records[idx];
}

export async function deleteRecord(file, id, message) {
  const records = await getCollection(file);
  const next = records.filter((r) => String(r.id) !== String(id));
  if (next.length === records.length) return null;
  // Prevent writing empty array to GitHub storage
  if (next.length === 0) return null;
  await writeJSON(file, next, message || `Delete record from ${file}`);
  return true;
}

export function asNumber(value, fallback = 0) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}
