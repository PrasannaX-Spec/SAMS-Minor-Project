import React from 'react';
import { LogOut, Menu } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

const Navbar = ({ title }) => {
  const { user, role, logout } = useAuth();
  const displayName = user?.first_name ? `${user.first_name} ${user.last_name || ''}`.trim() : user?.username || 'User';
  const initials = displayName.slice(0, 2).toUpperCase();

  const handleOpenMenu = () => {
    window.dispatchEvent(new CustomEvent('sgims-open-sidebar'));
  };

  return (
    <header className="top-navbar">
      <div className="navbar-left">
        <button type="button" className="mobile-menu-btn" onClick={handleOpenMenu} aria-label="Open navigation">
          <Menu size={18} />
        </button>
        <div className="page-title">{title}</div>
      </div>

      <div className="navbar-right">
        <div className="navbar-user-pill">
          <div className="user-avatar-sm" style={{ width: '30px', height: '30px', fontSize: '0.72rem' }}>
            {initials}
          </div>
          <div className="navbar-user-meta">
            <span className="navbar-user-name">{user?.username || displayName}</span>
            <span className="navbar-user-role">{role}</span>
          </div>
        </div>
        <button onClick={logout} className="btn btn-secondary btn-sm">
          <LogOut size={14} />
          Log out
        </button>
      </div>
    </header>
  );
};

export default Navbar;
