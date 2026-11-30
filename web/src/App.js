import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import './App.css';

// Layouts
import AdminLayout from './layouts/AdminLayout';
import ClientLayout from './layouts/ClientLayout';
import AuthLayout from './layouts/AuthLayout';

// Admin Pages
import AdminLogin from './pages/admin/AdminLogin';
import AdminDashboard from './pages/admin/AdminDashboard';
import GuardManagement from './pages/admin/GuardManagement';
import ClientManagement from './pages/admin/ClientManagement';
import SiteManagement from './pages/admin/SiteManagement';
import DutyScheduling from './pages/admin/DutyScheduling';
import AttendanceView from './pages/admin/AttendanceView';
import EmergencyAlerts from './pages/admin/EmergencyAlerts';
import IncidentManagement from './pages/admin/IncidentManagement';
import RequestManagement from './pages/admin/RequestManagement';

// Client Pages
import ClientLogin from './pages/client/ClientLogin';
import ClientDashboard from './pages/client/ClientDashboard';
import AssignedGuards from './pages/client/AssignedGuards';
import DutySchedules from './pages/client/DutySchedules';
import ClientEmergencyAlerts from './pages/client/EmergencyAlerts';
import IncidentMonitoring from './pages/client/IncidentMonitoring';
import RequestMonitoring from './pages/client/RequestMonitoring';

function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          {/* Public Root Redirect */}
          <Route path="/" element={<Navigate to="/admin/login" replace />} />

          {/* Auth Routes */}
          <Route element={<AuthLayout />}>
            <Route path="/admin/login" element={<AdminLogin />} />
            <Route path="/client/login" element={<ClientLogin />} />
          </Route>

          {/* Admin Protected Routes */}
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<Navigate to="/admin/dashboard" replace />} />
            <Route path="dashboard" element={<AdminDashboard />} />
            <Route path="guards" element={<GuardManagement />} />
            <Route path="clients" element={<ClientManagement />} />
            <Route path="sites" element={<SiteManagement />} />
            <Route path="schedules" element={<DutyScheduling />} />
            <Route path="attendance" element={<AttendanceView />} />
            <Route path="emergency" element={<EmergencyAlerts />} />
            <Route path="incidents" element={<IncidentManagement />} />
            <Route path="requests" element={<RequestManagement />} />
          </Route>

          {/* Client Protected Routes */}
          <Route path="/client" element={<ClientLayout />}>
            <Route index element={<Navigate to="/client/dashboard" replace />} />
            <Route path="dashboard" element={<ClientDashboard />} />
            <Route path="guards" element={<AssignedGuards />} />
            <Route path="schedules" element={<DutySchedules />} />
            <Route path="emergency" element={<ClientEmergencyAlerts />} />
            <Route path="incidents" element={<IncidentMonitoring />} />
            <Route path="requests" element={<RequestMonitoring />} />
          </Route>

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/admin/login" replace />} />
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;
