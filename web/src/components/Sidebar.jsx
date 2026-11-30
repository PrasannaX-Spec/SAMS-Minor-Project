import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

const Sidebar = () => {
  const { user, role, logout } = useAuth();
  const isAdmin = role === 'ADMIN';

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <div className="sidebar-brand">
          <span>🛡️ SGIMS</span>
          <span className="sidebar-role-badge">{role || 'PORTAL'}</span>
        </div>
      </div>

      <nav className="sidebar-nav">
        {isAdmin ? (
          <>
            <NavLink to="/admin/dashboard" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <span>📊</span> Dashboard
            </NavLink>
            <NavLink to="/admin/guards" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <span>👮</span> Guards
            </NavLink>
            <NavLink to="/admin/clients" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <span>🏢</span> Clients
            </NavLink>
            <NavLink to="/admin/sites" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <span>📍</span> Sites
            </NavLink>
            <NavLink to="/admin/schedules" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <span>📅</span> Duty Schedules
            </NavLink>
            <NavLink to="/admin/attendance" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <span>⏱️</span> Attendance
            </NavLink>
            <NavLink to="/admin/emergency" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <span>🚨</span> Emergency Alerts
            </NavLink>
            <NavLink to="/admin/incidents" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <span>⚠️</span> Incidents
            </NavLink>
            <NavLink to="/admin/requests" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <span>📝</span> Requests
            </NavLink>
          </>
        ) : (
          <>
            <NavLink to="/client/dashboard" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <span>📊</span> Overview
            </NavLink>
            <NavLink to="/client/guards" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <span>👮</span> Assigned Guards
            </NavLink>
            <NavLink to="/client/schedules" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <span>📅</span> Duty Schedules
            </NavLink>
            <NavLink to="/client/emergency" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <span>🚨</span> Emergency Alerts
            </NavLink>
            <NavLink to="/client/incidents" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <span>⚠️</span> Incident Monitoring
            </NavLink>
            <NavLink to="/client/requests" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <span>📝</span> Request Monitoring
            </NavLink>
          </>
        )}
      </nav>

      <div className="sidebar-footer">
        <div className="user-snippet">
          <div className="user-name">{user?.first_name ? `${user.first_name} ${user.last_name || ''}` : user?.username || 'User'}</div>
          <div className="user-role">{user?.email || role}</div>
        </div>
        <button onClick={logout} className="btn-logout" title="Sign out">
          Exit
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
