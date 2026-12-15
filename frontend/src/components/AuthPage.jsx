import React, { useState } from 'react';
import { apiRequest } from '../api.js';

export default function AuthPage({ onAuthSuccess }) {
  const [mode, setMode] = useState('login'); // 'login' | 'signup'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [dbError, setDbError] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setDbError('');
    setInfoMsg('');
    setSubmitting(true);

    try {
      const endpoint = mode === 'login' ? '/auth/login' : '/auth/signup';
      const body = mode === 'login' ? { email, password } : { name, email, password };
      const data = await apiRequest(endpoint, {
        method: 'POST',
        body: JSON.stringify(body),
      });
      onAuthSuccess(data.user, data.token);
    } catch (err) {
      setError(err.message);
      if (err.dbError) setDbError(err.dbError);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-wrapper">
      <div className="auth-card">
        <div className="auth-header">
          <div className="brand-inline">
            <span className="brand-dot" />
            <span className="brand-name">SentinelLab</span>
          </div>
          <h1>{mode === 'login' ? 'Welcome back' : 'Create account'}</h1>
          <p className="subtitle">
            {mode === 'login'
              ? 'Test Auth Bypass & Error-Based SQLi on Login.'
              : 'Register a new user in PostgreSQL.'}
          </p>
        </div>

        <div className="tab-switch">
          <button
            type="button"
            className={mode === 'login' ? 'active' : ''}
            onClick={() => { setMode('login'); setError(''); setDbError(''); }}
          >
            Login
          </button>
          <button
            type="button"
            className={mode === 'signup' ? 'active' : ''}
            onClick={() => { setMode('signup'); setError(''); setDbError(''); }}
          >
            Sign Up
          </button>
        </div>

        <form onSubmit={handleSubmit} className="auth-form">
          {mode === 'signup' && (
            <div className="field">
              <label>Full Name</label>
              <input
                type="text"
                placeholder="Enter your full name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
          )}

          <div className="field">
            <label>Email Address</label>
            <input
              type="text"
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="field">
            <label>Password</label>
            <input
              type="password"
              placeholder="Enter password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          {error && <div className="alert error">{error}</div>}
          {infoMsg && <div className="alert success">{infoMsg}</div>}
          {dbError && (
            <div className="sql-debug error-box">
              <span className="sql-label">PostgreSQL Error</span>
              <code>{dbError}</code>
            </div>
          )}

          <button type="submit" className="btn-primary full" disabled={submitting}>
            {submitting ? 'Processing...' : mode === 'login' ? 'Sign In' : 'Create Account'}
          </button>
        </form>
      </div>
    </div>
  );
}
