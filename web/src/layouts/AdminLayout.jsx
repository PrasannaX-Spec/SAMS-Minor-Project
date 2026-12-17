import React, { useEffect, useState } from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import RealtimeAlertToast from '../components/RealtimeAlertToast';
import { useAuth } from '../hooks/useAuth';
import { LoadingSpinner } from '../components/UIComponents';

const AdminLayout = () => {
  const { isAuthenticated, loading, isAdmin } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    const handler = () => setSidebarOpen(true);
    window.addEventListener('sgims-open-sidebar', handler);
    return () => window.removeEventListener('sgims-open-sidebar', handler);
  }, []);

  if (loading) {
    return <LoadingSpinner message="Checking authentication..." />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/admin/login" replace />;
  }

  if (!isAdmin) {
    return <Navigate to="/client/dashboard" replace />;
  }

  return (
    <div className="app-layout">
      <RealtimeAlertToast basePath="/admin" />
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="main-wrapper">
        <Outlet />
      </div>
    </div>
  );
};

export default AdminLayout;
