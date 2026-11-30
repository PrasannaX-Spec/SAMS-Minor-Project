import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import { useAuth } from '../hooks/useAuth';
import { LoadingSpinner } from '../components/UIComponents';

const ClientLayout = () => {
  const { user, isAuthenticated, loading, isClient } = useAuth();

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
      <Sidebar />
      <div className="main-wrapper">
        <Outlet />
      </div>
    </div>
  );
};

export default ClientLayout;
