import React, { useState, useEffect } from 'react';
import { apiRequest } from '../api.js';

export default function AdminPage({ currentUser }) {
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('id');
  const [order, setOrder] = useState('ASC');
  const [error, setError] = useState('');
  const [dbError, setDbError] = useState('');
  const [editingUser, setEditingUser] = useState(null);
  const [editForm, setEditForm] = useState({ name: '', email: '', role: 'user' });

  async function fetchUsers(term = search, sBy = sortBy, ord = order) {
    setError('');
    setDbError('');
    try {
      const qs = `search=${encodeURIComponent(term)}&sortBy=${encodeURIComponent(sBy)}&order=${encodeURIComponent(ord)}`;
      const data = await apiRequest(`/admin/users?${qs}`);
      setUsers(data.users);
    } catch (err) {
      setError(err.message);
      if (err.dbError) setDbError(err.dbError);
    }
  }

  useEffect(() => {
    fetchUsers('', 'id', 'ASC');
  }, []);

  function openEditModal(u) {
    setEditingUser(u);
    setEditForm({ name: u.name, email: u.email, role: u.role });
  }

  async function handleSaveEdit(e) {
    e.preventDefault();
    setError('');
    setDbError('');
    try {
      await apiRequest(`/admin/users/${editingUser.id}`, {
        method: 'PUT',
        body: JSON.stringify(editForm),
      });
      setEditingUser(null);
      fetchUsers();
    } catch (err) {
      setError(err.message);
      if (err.dbError) setDbError(err.dbError);
    }
  }

  async function handleToggleBlock(u) {
    setError('');
    setDbError('');
    try {
      await apiRequest(`/admin/users/${u.id}/block`, {
        method: 'PATCH',
        body: JSON.stringify({ is_blocked: !u.is_blocked }),
      });
      fetchUsers();
    } catch (err) {
      setError(err.message);
      if (err.dbError) setDbError(err.dbError);
    }
  }

  return (
    <div className="page-stack">
      <div className="stats-grid">
        <div className="stat-card">
          <span className="stat-label">Total Users</span>
          <span className="stat-value">{users.length}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Admins</span>
          <span className="stat-value accent">{users.filter((u) => u.role === 'admin').length}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Blocked Accounts</span>
          <span className="stat-value danger">{users.filter((u) => u.is_blocked).length}</span>
        </div>
      </div>

      <section className="panel">
        <div className="panel-header">
          <div>
            <h3>User Management (ORDER BY SQLi + Search SQLi + UPDATE SQLi)</h3>
            <p className="muted">
              Intercept <code>sortBy</code> in Burp Suite or edit directly to test Dynamic ORDER BY SQL Injection.
            </p>
          </div>
        </div>

        <form onSubmit={(e) => { e.preventDefault(); fetchUsers(search, sortBy, order); }} className="search-bar wrap">
          <input
            type="text"
            placeholder="Filter by name or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select value={sortBy} onChange={(e) => { setSortBy(e.target.value); fetchUsers(search, e.target.value, order); }}>
            <option value="id">Sort: ID</option>
            <option value="name">Sort: Name</option>
            <option value="email">Sort: Email</option>
            <option value="role">Sort: Role</option>
          </select>
          <select value={order} onChange={(e) => { setOrder(e.target.value); fetchUsers(search, sortBy, e.target.value); }}>
            <option value="ASC">ASC</option>
            <option value="DESC">DESC</option>
          </select>
          <button type="submit" className="btn-primary">Apply</button>
        </form>

        {error && <div className="alert error">{error}</div>}
        {dbError && (
          <div className="sql-debug error-box">
            <span className="sql-label">PostgreSQL Error</span>
            <code>{dbError}</code>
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
                <th>Status</th>
                <th className="align-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.length === 0 ? (
                <tr><td colSpan="6" className="empty-cell">No users matched.</td></tr>
              ) : (
                users.map((u) => (
                  <tr key={u.id}>
                    <td className="mono">{u.id}</td>
                    <td>{u.name}</td>
                    <td className="mono">{u.email}</td>
                    <td><span className={`role-badge ${u.role}`}>{u.role}</span></td>
                    <td>
                      <span className={`status-pill ${u.is_blocked ? 'blocked' : 'active'}`}>
                        {u.is_blocked ? 'Blocked' : 'Active'}
                      </span>
                    </td>
                    <td className="align-right actions-cell">
                      <button className="btn-sm" onClick={() => openEditModal(u)}>Edit</button>
                      {u.id !== currentUser.id && (
                        <button
                          className={`btn-sm ${u.is_blocked ? 'btn-unblock' : 'btn-block'}`}
                          onClick={() => handleToggleBlock(u)}
                        >
                          {u.is_blocked ? 'Unblock' : 'Block'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {editingUser && (
        <div className="modal-backdrop" onClick={() => setEditingUser(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Edit User #{editingUser.id}</h3>
              <button className="icon-close" onClick={() => setEditingUser(null)}>&times;</button>
            </div>
            <form onSubmit={handleSaveEdit} className="auth-form">
              <div className="field">
                <label>Name</label>
                <input
                  type="text"
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  required
                />
              </div>
              <div className="field">
                <label>Email</label>
                <input
                  type="text"
                  value={editForm.email}
                  onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                  required
                />
              </div>
              <div className="field">
                <label>Role</label>
                <select
                  value={editForm.role}
                  onChange={(e) => setEditForm({ ...editForm, role: e.target.value })}
                >
                  <option value="user">User</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn-ghost" onClick={() => setEditingUser(null)}>Cancel</button>
                <button type="submit" className="btn-primary">Save Changes</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
