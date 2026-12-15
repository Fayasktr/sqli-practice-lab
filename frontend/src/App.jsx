import React, { useState, useEffect } from 'react';
import AuthPage from './components/AuthPage.jsx';
import HomePage from './components/HomePage.jsx';
import AdminPage from './components/AdminPage.jsx';
import { apiRequest } from './api.js';

export default function App() {
  const [user, setUser] = useState(null);
  const [view, setView] = useState('home');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      setLoading(false);
      return;
    }
    apiRequest('/users/me')
      .then((data) => {
        setUser(data.user);
        setView(data.user.role === 'admin' ? 'admin' : 'home');
      })
      .catch(() => localStorage.removeItem('token'))
      .finally(() => setLoading(false));
  }, []);

  function handleAuthSuccess(loggedInUser, token) {
    localStorage.setItem('token', token);
    setUser(loggedInUser);
    setView(loggedInUser.role === 'admin' ? 'admin' : 'home');
  }

  function handleLogout() {
    localStorage.removeItem('token');
    setUser(null);
    setView('home');
  }

  if (loading) {
    return (
      <div className="center-screen">
        <div className="loader">Loading workspace...</div>
      </div>
    );
  }

  if (!user) {
    return <AuthPage onAuthSuccess={handleAuthSuccess} />;
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <span className="brand-dot" />
          <span className="brand-name">SentinelLab</span>
        </div>

        <nav className="nav-links">
          <button
            className={`nav-btn ${view === 'home' ? 'active' : ''}`}
            onClick={() => setView('home')}
          >
            Home &amp; Labs
          </button>
          {user.role === 'admin' && (
            <button
              className={`nav-btn ${view === 'admin' ? 'active' : ''}`}
              onClick={() => setView('admin')}
            >
              Admin Panel
            </button>
          )}
        </nav>

        <div className="user-controls">
          <div className="user-meta">
            <span className="user-name">{user.name}</span>
            <span className={`role-badge ${user.role}`}>{user.role}</span>
          </div>
          <button className="btn-ghost" onClick={handleLogout}>
            Sign Out
          </button>
        </div>
      </header>

      <main className="main-content">
        {view === 'admin' && user.role === 'admin' ? (
          <AdminPage currentUser={user} />
        ) : (
          <HomePage user={user} onUserUpdate={setUser} />
        )}
      </main>
    </div>
  );
}
