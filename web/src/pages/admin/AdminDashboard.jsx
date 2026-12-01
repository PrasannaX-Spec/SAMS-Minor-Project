import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertOctagon,
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  Clock,
  FileText,
  Users,
} from 'lucide-react';
import Navbar from '../../components/Navbar';
import { StatCard, LoadingSpinner, EmptyState } from '../../components/UIComponents';
import StatusBadge from '../../components/StatusBadge';
import { guardService } from '../../services/guardService';
import { scheduleService } from '../../services/scheduleService';
import { attendanceService } from '../../services/attendanceService';
import { emergencyService } from '../../services/emergencyService';
import { incidentService } from '../../services/incidentService';
import { requestService } from '../../services/requestService';
import { formatDateTime } from '../../utils/formatters';

const AdminDashboard = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalGuards: 0,
    activeGuards: 0,
    scheduledDuties: 0,
    todayAttendance: 0,
    pendingAlerts: 0,
    pendingIncidents: 0,
    pendingRequests: 0,
  });
  const [urgentAlerts, setUrgentAlerts] = useState([]);
  const [recentIncidents, setRecentIncidents] = useState([]);

  useEffect(() => {
    const fetchDashboardData = async () => {
      setLoading(true);
      try {
        const today = new Date().toISOString().split('T')[0];

        // Fetch parallel metrics safely
        const [
          guardsRes,
          schedulesRes,
          attendanceRes,
          alertsRes,
          incidentsRes,
          requestsRes,
        ] = await Promise.allSettled([
          guardService.getGuards(),
          scheduleService.getSchedules({ duty_date: today }),
          attendanceService.getAttendance({ duty_date: today }),
          emergencyService.getAlerts({ status: 'PENDING' }),
          incidentService.getIncidents({ status: 'SUBMITTED' }),
          requestService.getRequests({ status: 'SUBMITTED' }),
        ]);

        const guards = guardsRes.status === 'fulfilled' ? (guardsRes.value.results || guardsRes.value) : [];
        const schedules = schedulesRes.status === 'fulfilled' ? (schedulesRes.value.results || schedulesRes.value) : [];
        const attendance = attendanceRes.status === 'fulfilled' ? (attendanceRes.value.results || attendanceRes.value) : [];
        const alerts = alertsRes.status === 'fulfilled' ? (alertsRes.value.results || alertsRes.value) : [];
        const incidents = incidentsRes.status === 'fulfilled' ? (incidentsRes.value.results || incidentsRes.value) : [];
        const requests = requestsRes.status === 'fulfilled' ? (requestsRes.value.results || requestsRes.value) : [];

        const guardList = Array.isArray(guards) ? guards : [];
        const activeCount = guardList.filter((g) => g.is_active !== false).length;

        setStats({
          totalGuards: guardList.length,
          activeGuards: activeCount,
          scheduledDuties: Array.isArray(schedules) ? schedules.length : 0,
          todayAttendance: Array.isArray(attendance) ? attendance.length : 0,
          pendingAlerts: Array.isArray(alerts) ? alerts.length : 0,
          pendingIncidents: Array.isArray(incidents) ? incidents.length : 0,
          pendingRequests: Array.isArray(requests) ? requests.length : 0,
        });

        setUrgentAlerts(Array.isArray(alerts) ? alerts.slice(0, 5) : []);
        setRecentIncidents(Array.isArray(incidents) ? incidents.slice(0, 5) : []);
      } catch (err) {
        console.error('Error loading dashboard data:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  if (loading) {
    return (
      <>
        <Navbar title="Admin Operations Overview" />
        <LoadingSpinner message="Loading system metrics..." />
      </>
    );
  }

  return (
    <>
      <Navbar title="Operations Command Center" />
      <div className="content-body">
        {/* Urgent Alert Banner if pending emergency */}
        {stats.pendingAlerts > 0 && (
          <div
            className="alert alert-danger"
            style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }}
            onClick={() => navigate('/admin/emergency')}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
              <AlertOctagon size={18} />
              <strong>Attention:</strong> There are {stats.pendingAlerts} unhandled emergency alert(s) requiring immediate action!
            </span>
            <button className="btn btn-sm btn-danger">View Emergency Alerts</button>
          </div>
        )}

        {/* Top Operational Metrics */}
        <div className="stats-grid">
          <StatCard
            label="Total Security Guards"
            value={stats.totalGuards}
            icon={<Users size={24} />}
            onClick={() => navigate('/admin/guards')}
          />
          <StatCard
            label="Active Guards"
            value={stats.activeGuards}
            icon={<CheckCircle2 size={24} />}
            onClick={() => navigate('/admin/guards')}
          />
          <StatCard
            label="Today's Scheduled Duties"
            value={stats.scheduledDuties}
            icon={<CalendarDays size={24} />}
            onClick={() => navigate('/admin/schedules')}
          />
          <StatCard
            label="Today's Check-ins"
            value={stats.todayAttendance}
            icon={<Clock size={24} />}
            onClick={() => navigate('/admin/attendance')}
          />
          <StatCard
            label="Pending Emergency Alerts"
            value={stats.pendingAlerts}
            icon={<AlertOctagon size={24} />}
            onClick={() => navigate('/admin/emergency')}
          />
          <StatCard
            label="Pending Incidents"
            value={stats.pendingIncidents}
            icon={<AlertTriangle size={24} />}
            onClick={() => navigate('/admin/incidents')}
          />
          <StatCard
            label="Pending Guard Requests"
            value={stats.pendingRequests}
            icon={<FileText size={24} />}
            onClick={() => navigate('/admin/requests')}
          />
        </div>

        {/* Priority Emergency Alerts & Incidents */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(420px, 1fr))', gap: '24px' }}>
          <div className="card">
            <div className="card-header">
              <h2 className="card-title" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                <AlertOctagon size={18} /> Active Emergency Alerts
              </h2>
              <button className="btn btn-secondary btn-sm" onClick={() => navigate('/admin/emergency')}>
                View All
              </button>
            </div>
            {urgentAlerts.length === 0 ? (
              <EmptyState title="All clear" message="No active emergency alerts at this time." />
            ) : (
              <div className="table-responsive">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Timestamp</th>
                      <th>Guard</th>
                      <th>Site</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {urgentAlerts.map((alert) => (
                      <tr key={alert.id}>
                        <td>{formatDateTime(alert.created_at)}</td>
                        <td>{alert.guard_name || alert.guard?.user?.username || `Guard #${alert.guard}`}</td>
                        <td>{alert.site_name || alert.site?.name || `Site #${alert.site}`}</td>
                        <td>
                          <StatusBadge status={alert.status} />
                        </td>
                        <td>
                          <button
                            className="btn btn-danger btn-sm"
                            onClick={() => navigate('/admin/emergency')}
                          >
                            Respond
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="card">
            <div className="card-header">
              <h2 className="card-title" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                <AlertTriangle size={18} /> Open Incident Reports
              </h2>
              <button className="btn btn-secondary btn-sm" onClick={() => navigate('/admin/incidents')}>
                View All
              </button>
            </div>
            {recentIncidents.length === 0 ? (
              <EmptyState title="No open incidents" message="No pending incident reports from guards." />
            ) : (
              <div className="table-responsive">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Title</th>
                      <th>Guard</th>
                      <th>Site</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentIncidents.map((inc) => (
                      <tr key={inc.id}>
                        <td><strong>{inc.title}</strong></td>
                        <td>{inc.guard_name || inc.guard?.user?.username || `Guard #${inc.guard}`}</td>
                        <td>{inc.site_name || inc.site?.name || '-'}</td>
                        <td>
                          <StatusBadge status={inc.status} />
                        </td>
                        <td>
                          <button
                            className="btn btn-secondary btn-sm"
                            onClick={() => navigate('/admin/incidents')}
                          >
                            Review
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
};

export default AdminDashboard;
