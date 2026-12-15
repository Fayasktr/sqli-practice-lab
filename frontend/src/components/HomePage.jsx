import React, { useState, useEffect } from 'react';
import { apiRequest } from '../api.js';

export default function HomePage({ user, onUserUpdate }) {
  // UNION SQLi Directory state
  const [query, setQuery] = useState('');
  const [members, setMembers] = useState([]);
  const [dirSql, setDirSql] = useState('');
  const [dirError, setDirError] = useState('');
  const [dirDbError, setDirDbError] = useState('');

  // Second-Order SQLi state
  const [bio, setBio] = useState(user.bio || '');
  const [bioMsg, setBioMsg] = useState('');
  const [logs, setLogs] = useState([]);
  const [auditSql, setAuditSql] = useState('');
  const [auditError, setAuditError] = useState('');
  const [auditDbError, setAuditDbError] = useState('');

  async function searchMembers(term = '') {
    setDirError('');
    setDirDbError('');
    try {
      const data = await apiRequest(`/users/directory?q=${encodeURIComponent(term)}`);
      setMembers(data.members);
      setDirSql(data.executedQuery || '');
    } catch (err) {
      setDirSql('');
      setDirError(err.message);
      if (err.dbError) setDirDbError(err.dbError);
    }
  }

  async function handleSaveBio(e) {
    e.preventDefault();
    setBioMsg('');
    try {
      const data = await apiRequest('/users/me/bio', {
        method: 'PUT',
        body: JSON.stringify({ bio }),
      });
      onUserUpdate(data.user);
      setBioMsg(data.message);
    } catch (err) {
      setBioMsg(`Error: ${err.message}`);
    }
  }

  async function loadAuditLogs() {
    setAuditError('');
    setAuditDbError('');
    try {
      const data = await apiRequest('/users/me/audit-logs');
      setLogs(data.logs);
      setAuditSql(data.executedQuery || '');
    } catch (err) {
      setAuditSql('');
      setAuditError(err.message);
      if (err.dbError) setAuditDbError(err.dbError);
    }
  }

  useEffect(() => {
    searchMembers('');
  }, []);

  return (
    <div className="page-stack">
      <section className="hero-card">
        <div>
          <span className="eyebrow">Authenticated Session</span>
          <h2>Hello, {user.name}</h2>
          <p className="subtitle">
            Logged in as <strong>{user.email}</strong> &middot; Role:{' '}
            <span className={`role-badge ${user.role}`}>{user.role}</span> &middot; Tag:{' '}
            <code>{user.bio}</code>
          </p>
        </div>
        <div className="status-indicator">
          <span className="dot-green" />
          Account Active
        </div>
      </section>

      {/* LAB A: UNION-Based & Error-Based SQLi */}
      <section className="panel">
        <div className="panel-header">
          <div>
            <h3>Member Directory (UNION-Based &amp; Error-Based SQLi)</h3>
            <p className="muted">
              Search workspace members. Try extracting passwords or the hidden <code>secrets</code> table.
            </p>
          </div>
        </div>

        <form onSubmit={(e) => { e.preventDefault(); searchMembers(query); }} className="search-bar">
          <input
            type="text"
            placeholder="Search by name... e.g. ' UNION SELECT id, title, secret_value, 'SECRET' FROM secrets --"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <button type="submit" className="btn-primary">Search</button>
        </form>

        {dirSql && (
          <div className="sql-debug">
            <span className="sql-label">Executed SQL</span>
            <code>{dirSql}</code>
          </div>
        )}
        {dirError && (
          <div
            className="alert error"
            style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 12 }}
          >
            <span>{dirError}</span>
            <button type="button" className="btn-sm" onClick={() => searchMembers(query)}>
              Retry
            </button>
          </div>
        )}
        {dirDbError && (
          <div className="sql-debug error-box">
            <span className="sql-label">PostgreSQL Error</span>
            <code>{dirDbError}</code>
          </div>
        )}

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
              </tr>
            </thead>
            <tbody>
              {members.length === 0 ? (
                <tr><td colSpan="4" className="empty-cell">No members found.</td></tr>
              ) : (
                members.map((m, idx) => (
                  <tr key={`${m.id}-${idx}`}>
                    <td className="mono">{m.id}</td>
                    <td>{m.name}</td>
                    <td className="mono">{m.email}</td>
                    <td><span className={`role-badge ${m.role}`}>{m.role}</span></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* LAB B: Second-Order (Stored) SQLi */}
      <section className="panel">
        <div className="panel-header">
          <div>
            <h3>Activity Tag &amp; Audit Report (Second-Order / Stored SQLi)</h3>
            <p className="muted">
              Step 1 saves your tag <strong>safely</strong> (parameterized). Step 2 reads that stored tag and concatenates it unsafely!
            </p>
          </div>
        </div>

        <form onSubmit={handleSaveBio} className="search-bar">
          <input
            type="text"
            placeholder="Save payload tag... e.g. ' OR '1'='1"
            value={bio}
            onChange={(e) => setBio(e.target.value)}
          />
          <button type="submit" className="btn-primary">1. Save Tag (Safe)</button>
          <button type="button" className="btn-ghost" onClick={loadAuditLogs}>
            2. Load Audit Logs (Trigger)
          </button>
        </form>

        {bioMsg && <div className="alert success" style={{ marginBottom: 12 }}>{bioMsg}</div>}
        {auditSql && (
          <div className="sql-debug">
            <span className="sql-label">Triggered Second-Order SQL</span>
            <code>{auditSql}</code>
          </div>
        )}
        {auditError && <div className="alert error" style={{ marginBottom: 12 }}>{auditError}</div>}
        {auditDbError && (
          <div className="sql-debug error-box">
            <span className="sql-label">PostgreSQL Error</span>
            <code>{auditDbError}</code>
          </div>
        )}

        {logs.length > 0 && (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Action</th>
                  <th>Details</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((l, idx) => (
                  <tr key={`${l.id}-${idx}`}>
                    <td className="mono">{l.id}</td>
                    <td>{l.action}</td>
                    <td className="mono">{l.details}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
