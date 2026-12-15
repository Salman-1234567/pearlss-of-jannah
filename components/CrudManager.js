'use client';

import { useEffect, useState } from 'react';
import { useApi } from './useApi';

export default function CrudManager({
  endpoint,
  title,
  columns,
  fields,
  idKey = 'id',
  transform = (x) => x,
}) {
  const { request, loading, error } = useApi();
  const [items, setItems] = useState([]);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({});
  const [confirmDelete, setConfirmDelete] = useState(null);

  async function load() {
    try {
      const data = await request(endpoint);
      setItems(Array.isArray(data[title.toLowerCase()] || data.items || data.products || data.categories || data.banners) ?
        (data[title.toLowerCase()] || data.items || data.products || data.categories || data.banners) : []);
    } catch { /* handled */ }
  }

  useEffect(() => { load(); }, [endpoint]);

  function openForm(item) {
    if (item) {
      setEditing(item);
      setForm({ ...item });
    } else {
      const defaults = {};
      fields.forEach((f) => {
        if (f.type === 'bool') defaults[f.key] = !!f.default;
        else if (f.default !== undefined) defaults[f.key] = f.default;
        else defaults[f.key] = '';
      });
      setEditing(null);
      setForm(defaults);
    }
  }

  async function submit(e) {
    e.preventDefault();
    try {
      const payload = transform(form);
      if (editing) {
        await request(`${endpoint}/${encodeURIComponent(editing[idKey])}`, { method: 'PUT', body: payload });
      } else {
        await request(endpoint, { method: 'POST', body: payload });
      }
      setEditing(null);
      setForm({});
      await load();
    } catch { /* handled */ }
  }

  async function remove(item) {
    try {
      await request(`${endpoint}/${encodeURIComponent(item[idKey])}`, { method: 'DELETE' });
      setConfirmDelete(null);
      await load();
    } catch { /* handled */ }
  }

  return (
    <div>
      <div className="admin-actions-bar">
        <button className="primary-btn" onClick={() => openForm(null)}>+ Add {title.replace(/s$/, '')}</button>
      </div>
      {error ? <div className="form-error">{error}</div> : null}

      {items.length === 0 ? <div className="panel"><p className="muted">No records found.</p></div> : (
        <div className="panel table-scroll">
          <table className="admin-table">
            <thead><tr>{columns.map((c) => <th key={c.key}>{c.label}</th>)}<th>Actions</th></tr></thead>
            <tbody>
              {items.map((item) => (
                <tr key={item[idKey]}>
                  {columns.map((c) => (
                    <td key={c.key}>
                      {c.type === 'image' && item[c.key] ? (
                        <img src={item[c.key]} alt="" className="thumb" />
                      ) : c.type === 'bool' ? (
                        <span className="pill">{item[c.key] ? 'Yes' : 'No'}</span>
                      ) : (
                        String(item[c.key] == null ? '—' : item[c.key]).slice(0, 90)
                      )}
                    </td>
                  ))}
                  <td className="row-actions">
                    <button className="mini-btn" onClick={() => openForm(item)}>Edit</button>
                    <button className="mini-btn danger" onClick={() => setConfirmDelete(item)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editing ? (
        <div className="modal-backdrop" onClick={() => setEditing(null)}>
          <div className="admin-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <h2>Edit {title.replace(/s$/, '')}</h2>
              <button className="mini-btn" onClick={() => setEditing(null)}>Close</button>
            </div>
            <form onSubmit={submit} className="admin-form">
              <Fields fields={fields} form={form} setForm={setForm} />
              <div className="form-actions">
                <button type="submit" className="primary-btn" disabled={loading}>{loading ? 'Saving…' : 'Save Changes'}</button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {confirmDelete ? (
        <div className="modal-backdrop" onClick={() => setConfirmDelete(null)}>
          <div className="admin-modal small" onClick={(e) => e.stopPropagation()}>
            <h2>Delete this record?</h2>
            <p className="muted">This will commit a deletion to your GitHub repository.</p>
            <div className="form-actions">
              <button className="mini-btn" onClick={() => setConfirmDelete(null)}>Cancel</button>
              <button className="mini-btn danger" onClick={() => remove(confirmDelete)}>Delete</button>
            </div>
          </div>
        </div>
      ) : null}

      {!editing && Object.keys(form).length > 0 ? (
        <div className="modal-backdrop" onClick={() => setForm({})}>
          <div className="admin-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <h2>Add {title.replace(/s$/, '')}</h2>
              <button className="mini-btn" onClick={() => setForm({})}>Close</button>
            </div>
            <form onSubmit={submit} className="admin-form">
              <Fields fields={fields} form={form} setForm={setForm} />
              <div className="form-actions">
                <button type="submit" className="primary-btn" disabled={loading}>{loading ? 'Saving…' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function Fields({ fields, form, setForm }) {
  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));
  return (
    <>
      {fields.map((f) => {
        const value = form[f.key] == null ? '' : form[f.key];
        if (f.type === 'bool') {
          return (
            <label className="form-field checkbox-field" key={f.key}>
              <input type="checkbox" checked={!!value} onChange={(e) => set(f.key, e.target.checked)} />
              <span>{f.label}</span>
            </label>
          );
        }
        if (f.type === 'textarea') {
          return (
            <label className="form-field" key={f.key}>
              <span>{f.label}</span>
              <textarea value={value} rows={f.rows || 4} onChange={(e) => set(f.key, e.target.value)} />
            </label>
          );
        }
        if (f.type === 'select') {
          return (
            <label className="form-field" key={f.key}>
              <span>{f.label}</span>
              <select value={value} onChange={(e) => set(f.key, e.target.value)}>
                {(f.options || []).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </label>
          );
        }
        return (
          <label className="form-field" key={f.key}>
            <span>{f.label}</span>
            <input
              type={f.type || 'text'}
              value={value}
              placeholder={f.placeholder || ''}
              onChange={(e) => set(f.key, e.target.value)}
            />
          </label>
        );
      })}
    </>
  );
}
