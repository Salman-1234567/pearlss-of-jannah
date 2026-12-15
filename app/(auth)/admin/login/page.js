'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error || 'Login failed.');
        return;
      }
      router.push('/admin');
      router.refresh();
    } catch {
      setError('Unable to reach the server.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-page">
      <form className="login-card" onSubmit={submit}>
        <div className="login-brand">
          <span>PEARL</span>
          <small>PURSE</small>
        </div>
        <h1>Admin Login</h1>
        <p className="login-sub">Manage your Pearl Purse storefront.</p>

        {error ? <div className="form-error">{error}</div> : null}

        <label className="field-label">Admin Email</label>
        <input
          className="field-input"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="admin@pearlpurse.com"
          autoComplete="username"
          required
        />

        <label className="field-label">Password</label>
        <div className="password-wrap">
          <input
            className="field-input"
            type={show ? 'text' : 'password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter password"
            autoComplete="current-password"
            required
          />
          <button type="button" className="show-btn" onClick={() => setShow(!show)}>
            {show ? 'Hide' : 'Show'}
          </button>
        </div>

        <button className="primary-btn" type="submit" disabled={loading}>
          {loading ? 'Signing in…' : 'Login'}
        </button>
        <p className="login-note">Use the admin credentials configured in the environment. Passwords are never stored in browser code.</p>
        <a href="/" className="back-link">← Back to website</a>
      </form>
    </div>
  );
}
