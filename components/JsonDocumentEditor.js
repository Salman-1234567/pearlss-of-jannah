'use client';

import { useEffect, useState } from 'react';
import JsonEditor from './JsonEditor';
import { useApi } from './useApi';

export default function JsonDocumentEditor({ endpoint, dataKey, title }) {
  const { request, loading, error, setError } = useApi();
  const [doc, setDoc] = useState(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    request(endpoint).then((d) => setDoc(d[dataKey] || {})).catch(() => {});
  }, [endpoint, dataKey, request]);

  async function save() {
    setSaved(false);
    try {
      // Validate JSON serializability before committing
      JSON.stringify(doc);
      await request(endpoint, { method: 'PUT', body: doc });
      setSaved(true);
      window.setTimeout(() => setSaved(false), 2500);
    } catch { /* handled in hook */ }
  }

  if (!doc) return <div className="panel"><p className="muted">Loading…</p></div>;

  return (
    <div>
      {error ? <div className="form-error">{error}</div> : null}
      {saved ? <div className="form-success">Saved successfully. Refresh the website to see changes.</div> : null}
      <div className="panel">
        <JsonEditor value={doc} onChange={setDoc} />
      </div>
      <div className="form-actions sticky-actions">
        <button className="primary-btn" onClick={save} disabled={loading}>{loading ? 'Saving…' : `Save ${title}`}</button>
      </div>
    </div>
  );
}
