'use client';

import { useState } from 'react';
import { useApi } from '@/components/useApi';

export default function PasswordPage() {
  const { request, error } = useApi();
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [msg, setMsg] = useState('');

  async function submit(e) {
    e.preventDefault();
    setMsg('');
    if (next.length < 8) { setMsg('Password must be at least 8 characters.'); return; }
    if (next !== confirm) { setMsg('Passwords do not match.'); return; }
    try {
      const data = await request('/api/auth/change-password', {
        method: 'POST',
        body: { newPassword: next },
      });
      setMsg(data.message || 'Admin password updated.');
      setNext('');
      setConfirm('');
    } catch { /* handled by hook */ }
  }

  return (
    <div className="panel">
      <h2>Change Admin Password</h2>
      <p className="muted">The new password is hashed with scrypt and committed to GitHub. Environment variable ADMIN_PASSWORD_HASH, when set, always takes precedence.</p>
      <form onSubmit={submit} className="admin-form narrow">
        <label className="form-field">
          <span>New Password</span>
          <input type="password" value={next} onChange={(e) => setNext(e.target.value)} placeholder="Minimum 8 characters" />
        </label>
        <label className="form-field">
          <span>Confirm Password</span>
          <input type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
        </label>
        <button className="primary-btn" type="submit">Update Password</button>
      </form>
      {msg ? <div className="form-success">{msg}</div> : null}
      {error ? <div className="form-error">{error}</div> : null}
      <p className="muted" style={{ marginTop: 18 }}>To pre-generate a hash for Vercel: <code>node scripts/hash-password.js "your-new-password"</code></p>
    </div>
  );
}
