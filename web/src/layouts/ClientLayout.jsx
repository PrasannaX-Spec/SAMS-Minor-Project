import React, { useEffect, useState } from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import RealtimeAlertToast from '../components/RealtimeAlertToast';
import { useAuth } from '../hooks/useAuth';
import { LoadingSpinner } from '../components/UIComponents';

const ClientLayout = () => {
  const { isAuthenticated, loading, isClient } = useAuth();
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
    return <Navigate to="/client/login" replace />;
  }

  if (!isClient) {
    return <Navigate to="/admin/dashboard" replace />;
  }

  return (
    <div className="app-layout">
      <RealtimeAlertToast basePath="/client" />
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="main-wrapper">
        <Outlet />
      </div>
    </div>
  );
};

export default ClientLayout;
