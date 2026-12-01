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
  MapPin,
  Shield,
  Users,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

const Sidebar = () => {
  const { user, role, logout } = useAuth();
  const isAdmin = role === 'ADMIN';

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <div className="sidebar-brand">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
            <Shield size={18} />
            SGIMS
          </span>
          <span className="sidebar-role-badge">{role || 'PORTAL'}</span>
        </div>
      </div>

      <nav className="sidebar-nav">
        {isAdmin ? (
          <>
            <NavLink to="/admin/dashboard" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <LayoutDashboard size={17} /> Dashboard
            </NavLink>
            <NavLink to="/admin/guards" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <Users size={17} /> Guards
            </NavLink>
            <NavLink to="/admin/clients" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <Building2 size={17} /> Clients
            </NavLink>
            <NavLink to="/admin/sites" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <MapPin size={17} /> Sites
            </NavLink>
            <NavLink to="/admin/schedules" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <CalendarDays size={17} /> Duty Schedules
            </NavLink>
            <NavLink to="/admin/attendance" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <Clock size={17} /> Attendance
            </NavLink>
            <NavLink to="/admin/emergency" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <AlertOctagon size={17} /> Emergency Alerts
            </NavLink>
            <NavLink to="/admin/incidents" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <AlertTriangle size={17} /> Incidents
            </NavLink>
            <NavLink to="/admin/requests" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <FileText size={17} /> Requests
            </NavLink>
          </>
        ) : (
          <>
            <NavLink to="/client/dashboard" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <LayoutDashboard size={17} /> Overview
            </NavLink>
            <NavLink to="/client/guards" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <Users size={17} /> Assigned Guards
            </NavLink>
            <NavLink to="/client/schedules" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <CalendarDays size={17} /> Duty Schedules
            </NavLink>
            <NavLink to="/client/emergency" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <AlertOctagon size={17} /> Emergency Alerts
            </NavLink>
            <NavLink to="/client/incidents" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <AlertTriangle size={17} /> Incident Monitoring
            </NavLink>
            <NavLink to="/client/requests" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <FileText size={17} /> Request Monitoring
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
