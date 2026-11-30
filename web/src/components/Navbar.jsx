import React from 'react';
import { useAuth } from '../hooks/useAuth';

const Navbar = ({ title }) => {
  const { user, role, logout } = useAuth();

  return (
    <header className="top-navbar">
      <div className="page-title">{title}</div>
      <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
        <div style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>
          Logged in as: <strong style={{ color: 'var(--text-main)' }}>{user?.username}</strong> ({role})
        </div>
        <button onClick={logout} className="btn btn-secondary btn-sm">
          Log out
        </button>
      </div>
    </header>
  );
};

export default Navbar;
