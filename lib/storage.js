import fs from 'fs/promises';
import path from 'path';

const ROOT = process.cwd();
const DATA_DIR = path.join(/*turbopackIgnore: true*/ ROOT, 'data');

function hasGitHubConfig() {
  return !!(process.env.GITHUB_TOKEN && process.env.GITHUB_OWNER && process.env.GITHUB_REPO);
}

function getGitHubConfig() {
  return {
    token: process.env.GITHUB_TOKEN,
    owner: process.env.GITHUB_OWNER,
    repo: process.env.GITHUB_REPO,
    branch: process.env.GITHUB_BRANCH || 'main',
  };
}

function githubHeaders(token) {
  return {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'Content-Type': 'application/json',
    'User-Agent': 'pearl-purse-admin',
  };
}

async function githubFetch(url, options) {
  const res = await fetch(url, options);
  if (res.status === 403 && res.headers.get('x-ratelimit-remaining') === '0') {
    const reset = res.headers.get('x-ratelimit-reset');
    const waitSec = reset ? Math.max(1, Math.ceil((Number(reset) * 1000 - Date.now()) / 1000)) : 60;
    throw new Error(`GitHub API rate limit exceeded. Please try again in ${waitSec} seconds.`);
  }
  return res;
}

function encodeContent(content) {
  return Buffer.from(content, 'utf8').toString('base64');
}

function decodeContent(base64) {
  return Buffer.from(base64.replace(/\n/g, ''), 'base64').toString('utf8');
}

function normalizeRepoPath(p) {
  return p.replace(/^\/+/, '').replace(/\\/g, '/');
}

async function githubGetFile(repoPath) {
  const { token, owner, repo, branch } = getGitHubConfig();
  const rp = normalizeRepoPath(repoPath);
  const url = `https://api.github.com/repos/${owner}/${repo}/contents/${rp}?ref=${encodeURIComponent(branch)}`;
  const res = await githubFetch(url, { headers: githubHeaders(token), cache: 'no-store' });
  if (res.status === 404) return null;
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`GitHub read failed (${res.status}): ${text.slice(0, 200)}`);
  }
  const data = await res.json();
  if (Array.isArray(data)) return { type: 'dir', data };
  return {
    type: 'file',
    sha: data.sha,
    path: data.path,
    content: data.content ? decodeContent(data.content) : '',
  };
}

async function githubPutFile(repoPath, content, message, options = {}) {
  const { token, owner, repo, branch } = getGitHubConfig();
  const rp = normalizeRepoPath(repoPath);

  // retry once on conflict
  for (let attempt = 0; attempt < 2; attempt++) {
    let sha = options.sha;
    if (!sha) {
      const existing = await githubGetFile(rp);
      if (existing && existing.type === 'file') sha = existing.sha;
    }

    const body = {
      message,
      content: encodeContent(content),
      branch,
    };
    if (sha) body.sha = sha;

    const url = `https://api.github.com/repos/${owner}/${repo}/contents/${rp}`;
    const res = await githubFetch(url, {
      method: 'PUT',
      headers: githubHeaders(token),
      body: JSON.stringify(body),
    });

    if (res.ok) {
      const data = await res.json();
      return { sha: data.content?.sha, path: data.content?.path, committed: true };
    }

    const text = await res.text();
    // Conflict: refetch sha and retry
    if (res.status === 409 && attempt === 0) {
      options.sha = undefined;
      continue;
    }
    throw new Error(`GitHub write failed (${res.status}): ${text.slice(0, 200)}`);
  }
  throw new Error('GitHub write failed after retry');
}

async function githubDeleteFile(repoPath, message) {
  const { token, owner, repo, branch } = getGitHubConfig();
  const rp = normalizeRepoPath(repoPath);
  const existing = await githubGetFile(rp);
  if (!existing || existing.type !== 'file') return { deleted: false };
  const url = `https://api.github.com/repos/${owner}/${repo}/contents/${rp}`;
  const res = await githubFetch(url, {
    method: 'DELETE',
    headers: githubHeaders(token),
    body: JSON.stringify({ message, sha: existing.sha, branch }),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`GitHub delete failed (${res.status}): ${text.slice(0, 200)}`);
  }
  return { deleted: true };
}

async function githubListDir(repoPath) {
  const existing = await githubGetFile(repoPath);
  if (!existing) return [];
  if (existing.type === 'dir') return existing.data;
  return [];
}

// ---------- Public API ----------

export function isGitHubStorage() {
  return hasGitHubConfig();
}

export async function readJSON(fileName) {
  const name = fileName.endsWith('.json') ? fileName : `${fileName}.json`;
  if (hasGitHubConfig()) {
    const repoPath = `data/${name}`;
    let file;
    try {
      file = await githubGetFile(repoPath);
    } catch {
      // GitHub API failed (auth error, not found, etc.)
      // fall back to local data
    }
    if (!file || file.type !== 'file') {
      // fallback to local default if present
      return readLocalJSON(name);
    }
    return JSON.parse(file.content || 'null');
  }
  return readLocalJSON(name);
}

async function readLocalJSON(name) {
  const filePath = path.join(/*turbopackIgnore: true*/ DATA_DIR, name);
  const raw = await fs.readFile(filePath, 'utf8');
  return JSON.parse(raw);
}

export async function writeJSON(fileName, data, message) {
  const name = fileName.endsWith('.json') ? fileName : `${fileName}.json`;
  const content = JSON.stringify(data, null, 2) + '\n';
  // Validate JSON round-trip
  JSON.parse(content);

  // Never overwrite existing data with an empty array
  const hasExistingData = await isGitHubStorage() && data !== null && data !== undefined;
  const dataIsEmptyArray = Array.isArray(data) && data.length === 0;

  if (hasExistingData && dataIsEmptyArray) {
    throw new Error(`Cannot overwrite ${name} with an empty array.`);
  }

  if (hasGitHubConfig()) {
    const repoPath = `data/${name}`;
    const commitMessage = `${message || `Update ${name}`} [skip ci]`;
    return githubPutFile(repoPath, content, commitMessage);
  }

  const filePath = path.join(/*turbopackIgnore: true*/ DATA_DIR, name);
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  // atomic-ish write: write temp then rename
  const tmp = filePath + '.tmp';
  await fs.writeFile(tmp, content, 'utf8');
  await fs.rename(tmp, filePath);
  return { ok: true, mode: 'local' };
}

export async function listMedia(dir) {
  const safeDir = normalizeRepoPath(dir).replace(/^(\.\.(\/|\\|$))+/, '');
  if (hasGitHubConfig()) {
    const items = await githubListDir(safeDir);
    return items
      .filter((it) => it.type === 'file')
      .map((it) => ({
        name: it.name,
        path: it.path,
        url: `https://raw.githubusercontent.com/${getGitHubConfig().owner}/${getGitHubConfig().repo}/${getGitHubConfig().branch}/${it.path}`,
        sha: it.sha,
        size: it.size,
      }));
  }
  // local
  const abs = path.join(/*turbopackIgnore: true*/ ROOT, safeDir);
  try {
    const entries = await fs.readdir(abs, { withFileTypes: true });
    return entries
      .filter((e) => e.isFile())
      .map((e) => ({
        name: e.name,
        path: path.join(safeDir, e.name).replace(/\\/g, '/'),
        url: '/' + path.join(safeDir, e.name).replace(/\\/g, '/').replace(/^public\//, ''),
        size: null,
      }));
  } catch (e) {
    return [];
  }
}

export async function uploadFile(repoPath, base64Data, message) {
  const rp = normalizeRepoPath(repoPath);
  if (hasGitHubConfig()) {
    const { token, owner, repo, branch } = getGitHubConfig();
    // check existing for sha
    let sha;
    const existing = await githubGetFile(rp);
    if (existing && existing.type === 'file') sha = existing.sha;

    const body = { message: `${message || `Upload ${rp}`} [skip ci]`, content: base64Data, branch };
    if (sha) body.sha = sha;
    const url = `https://api.github.com/repos/${owner}/${repo}/contents/${rp}`;
    const res = await githubFetch(url, {
      method: 'PUT',
      headers: githubHeaders(token),
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const text = await res.text();
      throw new Error(`GitHub upload failed (${res.status}): ${text.slice(0, 200)}`);
    }
    const data = await res.json();
    const rawUrl = `https://raw.githubusercontent.com/${owner}/${repo}/${branch}/${rp}`;
    return { ok: true, path: rp, url: rawUrl, sha: data.content?.sha };
  }

  // local
  const abs = path.join(/*turbopackIgnore: true*/ ROOT, rp);
  await fs.mkdir(path.dirname(abs), { recursive: true });
  const buffer = Buffer.from(base64Data, 'base64');
  await fs.writeFile(abs, buffer);
  const publicUrl = '/' + rp.replace(/^public\//, '').replace(/\\/g, '/');
  return { ok: true, path: rp, url: publicUrl, mode: 'local' };
}

export async function deleteFile(repoPath, message) {
  const rp = normalizeRepoPath(repoPath);
  if (hasGitHubConfig()) {
    return githubDeleteFile(rp, `${message || `Delete ${rp}`} [skip ci]`);
  }
  const abs = path.join(/*turbopackIgnore: true*/ ROOT, rp);
  try {
    await fs.unlink(abs);
    return { deleted: true, mode: 'local' };
  } catch (e) {
    return { deleted: false };
  }
}

export async function readJSONSafe(fileName, fallback) {
  try {
    return await readJSON(fileName);
  } catch (e) {
    return fallback;
  }
}
