'use client';

function isObject(v) {
  return v && typeof v === 'object' && !Array.isArray(v);
}

export default function JsonEditor({ value, onChange, path = [] }) {
  function setAt(key, val) {
    const next = Array.isArray(value)
      ? [...value]
      : { ...value };
    next[key] = val;
    onChange(next);
  }

  if (Array.isArray(value)) {
    return (
      <div className="json-array">
        {value.map((item, i) => (
          <div className="json-array-item" key={i}>
            <div className="json-array-head">
              <span>Item {i + 1}</span>
              <button type="button" className="mini-btn danger" onClick={() => onChange(value.filter((_, idx) => idx !== i))}>Remove</button>
            </div>
            <JsonEditor value={item} onChange={(v) => {
              const next = [...value];
              next[i] = v;
              onChange(next);
            }} />
          </div>
        ))}
        <button type="button" className="mini-btn" onClick={() => onChange([...value, isObject(value[0]) ? { ...value[0] } : ''])}>+ Add Item</button>
      </div>
    );
  }

  if (isObject(value)) {
    return (
      <div className="json-object">
        {Object.keys(value).map((key) => (
          <div className="json-row" key={key}>
            <div className="json-key">{key.replace(/([A-Z])/g, ' $1').replace(/^./, (s) => s.toUpperCase())}</div>
            <JsonEditor value={value[key]} onChange={(v) => setAt(key, v)} path={[...path, key]} />
          </div>
        ))}
      </div>
    );
  }

  if (typeof value === 'boolean') {
    return (
      <label className="checkbox-field">
        <input type="checkbox" checked={value} onChange={(e) => onChange(e.target.checked)} />
        <span>{value ? 'Enabled' : 'Disabled'}</span>
      </label>
    );
  }

  if (typeof value === 'number') {
    return <input className="field-input small" type="number" value={value} onChange={(e) => onChange(Number(e.target.value))} />;
  }

  const isLong = String(value).length > 60;
  if (isLong || String(path[path.length - 1] || '').toLowerCase().includes('text') || String(path[path.length - 1] || '').toLowerCase().includes('description')) {
    return <textarea className="field-input" rows={3} value={String(value)} onChange={(e) => onChange(e.target.value)} />;
  }

  return <input className="field-input" type="text" value={String(value)} onChange={(e) => onChange(e.target.value)} />;
}
