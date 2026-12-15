'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useApi } from '@/components/useApi';

const FOLDERS = ['products', 'categories', 'banners', 'site'];
const MAX_INPUT_BYTES = 8 * 1024 * 1024;
const MAX_BASE64_LENGTH = Math.floor(2 * 1024 * 1024 * 1.34);

function optimizeImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Could not decode image.'));
      img.onload = () => {
        let { width, height } = img;
        const max = 1400;
        if (width > max || height > max) {
          const ratio = Math.min(max / width, max / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject(new Error('Canvas is unavailable in this browser.'));
        ctx.drawImage(img, 0, 0, width, height);

        let dataUrl = canvas.toDataURL('image/webp', 0.82);
        let ext = 'webp';
        if (!dataUrl.startsWith('data:image/webp')) {
          dataUrl = canvas.toDataURL('image/jpeg', 0.82);
          ext = 'jpg';
        }
        let quality = 0.82;
        while (dataUrl.length > MAX_BASE64_LENGTH && quality > 0.5) {
          quality -= 0.1;
          dataUrl = ext === 'webp'
            ? canvas.toDataURL('image/webp', quality)
            : canvas.toDataURL('image/jpeg', quality);
        }
        if (dataUrl.length > MAX_BASE64_LENGTH) {
          return reject(new Error('Image is too large after optimization. Use a smaller image.'));
        }
        resolve({ content: dataUrl.split(',')[1], ext });
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

export default function MediaPage() {
  const { request, loading, error } = useApi();
  const [folder, setFolder] = useState('products');
  const [files, setFiles] = useState([]);
  const [notice, setNotice] = useState('');
  const [noticeType, setNoticeType] = useState('success');
  const [preview, setPreview] = useState(null);
  const [search, setSearch] = useState('');
  const [copied, setCopied] = useState('');

  const load = useCallback(async () => {
    try {
      const d = await request(`/api/media?folder=${encodeURIComponent(folder)}`);
      setFiles(d.files || []);
      setMode(d.mode || 'local');
    } catch { /* handled */ }
  }, [request, folder]);
  const [mode, setMode] = useState('local');

  useEffect(() => { load(); }, [load]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return q ? files.filter((f) => `${f.name} ${f.publicPath}`.toLowerCase().includes(q)) : files;
  }, [files, search]);

  async function upload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setNotice('');
    try {
      if (!file.type.startsWith('image/')) throw new Error('Please choose an image file.');
      if (file.size > MAX_INPUT_BYTES) throw new Error('Please choose an image under 8MB.');
      const optimized = await optimizeImage(file);
      const base = file.name.replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9-]/g, '-').toLowerCase() || 'image';
      const d = await request('/api/media', {
        method: 'POST',
        body: { folder, fileName: `${base}.${optimized.ext}`, content: optimized.content },
      });
      setNotice(`Uploaded successfully. Saved path: ${d.file.publicPath}`);
      setNoticeType('success');
      setPreview(d.file);
      await load();
    } catch (err) {
      setNotice(`Upload failed: ${err.message}`);
      setNoticeType('error');
    }
    e.target.value = '';
  }

  async function copyPath(file) {
    try {
      await navigator.clipboard.writeText(file.publicPath || file.path);
      setCopied(file.path);
      window.setTimeout(() => setCopied(''), 1800);
    } catch {
      setNotice('Copy is unavailable in this browser. Select and copy the path manually.');
      setNoticeType('error');
    }
  }

  async function remove(file) {
    if (!window.confirm(`Delete ${file.name}? This commits a deletion to the GitHub repository.`)) return;
    try {
      const checks = await Promise.allSettled([
        request('/api/products?includeDisabled=true'),
        request('/api/categories'),
        request('/api/banners'),
        request('/api/homepage'),
      ]);
      const used = checks.some((result) => {
        if (result.status !== 'fulfilled') return false;
        const text = JSON.stringify(result.value);
        return text.includes(file.publicPath) || text.includes(file.path) || text.includes(file.name);
      });
      if (used && !window.confirm('This image appears to be referenced by products, categories, banners or homepage settings. Delete it anyway?')) return;
      await request('/api/media', { method: 'DELETE', body: { path: file.path } });
      if (preview?.path === file.path) setPreview(null);
      setNotice(`Deleted ${file.name}.`);
      setNoticeType('success');
      await load();
    } catch (err) {
      setNotice(`Delete failed: ${err.message}`);
      setNoticeType('error');
    }
  }

  return (
    <div>
      {error ? <div className="form-error">{error}</div> : null}
      {notice ? <div className={noticeType === 'error' ? 'form-error' : 'form-success'}>{notice}</div> : null}

      <div className="admin-actions-bar">
        <select className="admin-select" value={folder} onChange={(e) => { setFolder(e.target.value); setPreview(null); }} aria-label="Media folder">
          {FOLDERS.map((f) => <option key={f} value={f}>{f}</option>)}
        </select>
        <label className="primary-btn file-label">
          {loading ? 'Processing…' : '+ Upload Image'}
          <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={upload} hidden />
        </label>
        <input
          className="admin-select"
          style={{ minWidth: '240px' }}
          value={search}
          placeholder="Search images or paths"
          onChange={(e) => setSearch(e.target.value)}
          aria-label="Search media"
        />
        <span className="pill">Storage: {mode}</span>
      </div>

      <p className="muted">
        Images are committed to the GitHub repository and remain available after refresh and redeployment.
        Uploads are resized to 1400px and converted to WebP where the browser supports it. Copy the saved path and paste it into a product image field.
      </p>

      {filtered.length === 0 ? <div className="panel"><p className="muted">No images in this folder.</p></div> : (
        <div className="media-grid">
          {filtered.map((f) => (
            <div className={`media-card${preview?.path === f.path ? ' selected' : ''}`} key={f.path}>
              <img src={f.url} alt={f.name} loading="lazy" onClick={() => setPreview(f)} />
              <div className="media-card-body">
                <span title={f.publicPath}>{f.name}</span>
                <div className="order-actions">
                  <button className="mini-btn" onClick={() => copyPath(f)}>{copied === f.path ? 'Copied' : 'Copy Path'}</button>
                  <button className="mini-btn danger" onClick={() => remove(f)}>Delete</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {preview ? (
        <div className="modal-backdrop" onClick={() => setPreview(null)}>
          <div className="admin-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <h2>{preview.name}</h2>
              <button className="mini-btn" onClick={() => setPreview(null)}>Close</button>
            </div>
            <img src={preview.url} alt={preview.name} className="media-preview" />
            <p className="section-label">Saved image path — copy this into product/category/banner fields</p>
            <div className="media-path">{preview.publicPath || preview.path}</div>
            <div className="form-actions">
              <button className="primary-btn" onClick={() => copyPath(preview)}>{copied === preview.path ? 'Copied!' : 'Copy Path'}</button>
              <button className="mini-btn danger" onClick={() => remove(preview)}>Delete Image</button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
