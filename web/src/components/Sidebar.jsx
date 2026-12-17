import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  AlertOctagon,
  AlertTriangle,
  Building2,
  CalendarDays,
  Clock,
  FileText,
  LayoutDashboard,
  LogOut,
  MapPin,
  Shield,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

const Sidebar = ({ isOpen = false, onClose }) => {
  const { user, role, logout } = useAuth();
  const isAdmin = role === 'ADMIN';
  const displayName = user?.first_name ? `${user.first_name} ${user.last_name || ''}`.trim() : user?.username || 'User';
  const initials = displayName.slice(0, 2).toUpperCase();

  const handleNavClick = () => {
    if (onClose) onClose();
  };

  return (
    <>
      {isOpen && <div className="sidebar-backdrop" onClick={onClose} />}
      <aside className={`sidebar ${isOpen ? 'sidebar--open' : ''}`}>
        <div className="sidebar-header">
          <div className="sidebar-brand">
            <span className="brand-icon-box">
              <Shield size={18} />
            </span>
            <span>SAMS</span>
            <span className="sidebar-role-badge">{role || 'PORTAL'}</span>
          </div>
          {onClose && (
            <button type="button" className="sidebar-close-btn" onClick={onClose} aria-label="Close menu">
              <X size={16} />
            </button>
          )}
        </div>

        <nav className="sidebar-nav">
          {isAdmin ? (
            <>
              <div className="sidebar-section-label">Menu</div>
              <NavLink to="/admin/dashboard" onClick={handleNavClick} className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
                <LayoutDashboard size={17} /> Dashboard
              </NavLink>
              <NavLink to="/admin/guards" onClick={handleNavClick} className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
                <Users size={17} /> Guards
              </NavLink>
              <NavLink to="/admin/clients" onClick={handleNavClick} className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
                <Building2 size={17} /> Clients
              </NavLink>
              <NavLink to="/admin/sites" onClick={handleNavClick} className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
                <MapPin size={17} /> Sites
              </NavLink>
              <NavLink to="/admin/schedules" onClick={handleNavClick} className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
                <CalendarDays size={17} /> Duty Schedules
              </NavLink>
              <NavLink to="/admin/attendance" onClick={handleNavClick} className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
                <Clock size={17} /> Attendance
              </NavLink>

              <div className="sidebar-section-label">Operations</div>
              <NavLink to="/admin/emergency" onClick={handleNavClick} className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
                <AlertOctagon size={17} /> Emergency Alerts
              </NavLink>
              <NavLink to="/admin/incidents" onClick={handleNavClick} className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
                <AlertTriangle size={17} /> Incidents
              </NavLink>
              <NavLink to="/admin/requests" onClick={handleNavClick} className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
                <FileText size={17} /> Requests
              </NavLink>
            </>
          ) : (
            <>
              <div className="sidebar-section-label">Menu</div>
              <NavLink to="/client/dashboard" onClick={handleNavClick} className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
                <LayoutDashboard size={17} /> Overview
              </NavLink>
              <NavLink to="/client/guards" onClick={handleNavClick} className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
                <Users size={17} /> Assigned Guards
              </NavLink>
              <NavLink to="/client/schedules" onClick={handleNavClick} className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
                <CalendarDays size={17} /> Duty Schedules
              </NavLink>

              <div className="sidebar-section-label">Monitoring</div>
              <NavLink to="/client/emergency" onClick={handleNavClick} className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
                <AlertOctagon size={17} /> Emergency Alerts
              </NavLink>
              <NavLink to="/client/incidents" onClick={handleNavClick} className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
                <AlertTriangle size={17} /> Incident Monitoring
              </NavLink>
              <NavLink to="/client/requests" onClick={handleNavClick} className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
                <FileText size={17} /> Request Monitoring
              </NavLink>
            </>
          )}
        </nav>

        <div className="sidebar-footer">
          <div className="user-snippet">
            <div className="user-avatar-sm">{initials}</div>
            <div style={{ minWidth: 0 }}>
              <div className="user-name">{displayName}</div>
              <div className="user-role">{user?.email || role}</div>
            </div>
          </div>
          <button onClick={logout} className="btn-logout" title="Sign out">
            <LogOut size={13} />
            Exit
          </button>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
