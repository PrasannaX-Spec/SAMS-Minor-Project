import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import { useAuth } from '../hooks/useAuth';
import { LoadingSpinner } from '../components/UIComponents';

const AdminLayout = () => {
  const { user, isAuthenticated, loading, isAdmin } = useAuth();

  if (loading) {
    return <LoadingSpinner message="Checking authentication..." />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/admin/login" replace />;
  }

  if (!isAdmin) {
    // If authenticated but not admin, redirect to client portal if client
    return <Navigate to="/client/dashboard" replace />;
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

export default AdminLayout;
