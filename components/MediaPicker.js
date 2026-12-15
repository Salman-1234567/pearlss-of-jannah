'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useApi } from './useApi';
import { optimizeImageForUpload } from '@/lib/client-image';

const FOLDERS = ['products', 'categories', 'banners', 'site'];

export default function MediaPicker({
  open,
  onClose,
  folder = 'products',
  selected = [],
  onSelect,
  title = 'Select Images',
}) {
  const { request, loading, error } = useApi();
  const [activeFolder, setActiveFolder] = useState(folder);
  const [files, setFiles] = useState([]);
  const [search, setSearch] = useState('');
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    try {
      const data = await request(`/api/media?folder=${encodeURIComponent(activeFolder)}`);
      setFiles(data.files || []);
    } catch { /* handled by hook */ }
  }, [request, activeFolder]);

  useEffect(() => {
    if (open) load();
  }, [open, load]);

  useEffect(() => {
    setActiveFolder(folder);
  }, [folder, open]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return q ? files.filter((f) => `${f.name} ${f.publicPath}`.toLowerCase().includes(q)) : files;
  }, [files, search]);

  function toggle(file) {
    const path = file.publicPath || file.path;
    if (selected.includes(path)) {
      onSelect(selected.filter((item) => item !== path));
    } else {
      onSelect([...selected, path]);
    }
  }

  async function upload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setNotice('');
    try {
      if (file.size > 8 * 1024 * 1024) throw new Error('Please choose an image under 8MB.');
      const optimized = await optimizeImageForUpload(file);
      const base = file.name.replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9-]/g, '-').toLowerCase() || 'image';
      const data = await request('/api/media', {
        method: 'POST',
        body: {
          folder: activeFolder,
          fileName: `${base}.${optimized.ext}`,
          content: optimized.content,
        },
      });
      const path = data.file.publicPath;
      if (!selected.includes(path)) onSelect([...selected, path]);
      setNotice(`Uploaded ${data.file.name}. It is now selected.`);
      await load();
    } catch (err) {
      setNotice(`Upload failed: ${err.message}`);
    }
    e.target.value = '';
  }

  if (!open) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="admin-modal" onClick={(e) => e.stopPropagation()} style={{ width: 'min(980px, 100%)' }}>
        <div className="modal-head">
          <h2>{title}</h2>
          <button type="button" className="mini-btn" onClick={onClose}>Done</button>
        </div>

        {error ? <div className="form-error">{error}</div> : null}
        {notice ? <div className="form-success">{notice}</div> : null}

        <div className="media-toolbar">
          <select
            className="admin-select"
            value={activeFolder}
            onChange={(e) => setActiveFolder(e.target.value)}
            aria-label="Media folder"
          >
            {FOLDERS.map((f) => <option key={f} value={f}>{f}</option>)}
          </select>
          <label className="primary-btn file-label">
            {loading ? 'Processing…' : '+ Upload New'}
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              onChange={upload}
              hidden
            />
          </label>
          <input
            className="admin-select"
            style={{ minWidth: '220px' }}
            value={search}
            placeholder="Search images"
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search images"
          />
          <span className="pill">{selected.length} selected</span>
        </div>

        <p className="muted">
          Click images to add or remove them from this product. Uploads are resized and committed to GitHub, so they persist after refresh and deployment.
        </p>

        {filtered.length === 0 ? (
          <div className="panel"><p className="muted">No images found in this folder.</p></div>
        ) : (
          <div className="media-grid">
            {filtered.map((f) => {
              const path = f.publicPath || f.path;
              const isSelected = selected.includes(path);
              return (
                <button
                  type="button"
                  key={f.path}
                  className={`media-card${isSelected ? ' selected' : ''}`}
                  onClick={() => toggle(f)}
                  aria-pressed={isSelected}
                >
                  <img src={f.url} alt={f.name} loading="lazy" />
                  <div className="media-card-body">
                    <span title={path}>{isSelected ? '✓ ' : ''}{f.name}</span>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        <div className="form-actions">
          <button type="button" className="primary-btn" onClick={onClose}>Use Selected Images</button>
        </div>
      </div>
    </div>
  );
}
