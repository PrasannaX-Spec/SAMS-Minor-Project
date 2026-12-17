import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertOctagon,
  AlertTriangle,
  CalendarPlus,
  Clock,
  FileText,
} from 'lucide-react';
import Navbar from '../../components/Navbar';
import {
  AnalyticsBarChart,
  CompletionGauge,
  EmptyState,
  LoadingSpinner,
  StatCard,
} from '../../components/UIComponents';
import StatusBadge from '../../components/StatusBadge';
import { guardService } from '../../services/guardService';
import { clientService } from '../../services/clientService';
import { siteService } from '../../services/siteService';
import { scheduleService } from '../../services/scheduleService';
import { attendanceService } from '../../services/attendanceService';
import { emergencyService } from '../../services/emergencyService';
import { incidentService } from '../../services/incidentService';
import { requestService } from '../../services/requestService';
import { formatDateTime } from '../../utils/formatters';

const buildWeeklyScheduleBars = (allSchedules) => {
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const now = new Date();
  const bars = [];

  for (let offset = 6; offset >= 0; offset -= 1) {
    const d = new Date(now);
    d.setDate(now.getDate() - offset);
    const iso = d.toISOString().split('T')[0];
    const count = allSchedules.filter(
      (s) => s.duty_date === iso && s.status !== 'CANCELLED'
    ).length;
    bars.push({
      label: dayNames[d.getDay()],
      value: count,
    });
  }
  return bars;
};

const AdminDashboard = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalGuards: 0,
    activeGuards: 0,
    totalClients: 0,
    totalSites: 0,
    scheduledDuties: 0,
    todayAttendance: 0,
    pendingAlerts: 0,
    pendingIncidents: 0,
    pendingRequests: 0,
  });
  const [weeklyBars, setWeeklyBars] = useState([]);
  const [urgentAlerts, setUrgentAlerts] = useState([]);
  const [recentIncidents, setRecentIncidents] = useState([]);
  const [pendingRequests, setPendingRequests] = useState([]);

  useEffect(() => {
    const fetchDashboardData = async () => {
      setLoading(true);
      try {
        const today = new Date().toISOString().split('T')[0];

        const [
          guardsRes,
          clientsRes,
          sitesRes,
          schedulesRes,
          attendanceRes,
          alertsRes,
          incidentsRes,
          requestsRes,
        ] = await Promise.allSettled([
          guardService.getGuards(),
          clientService.getClients(),
          siteService.getSites(),
          scheduleService.getSchedules(),
          attendanceService.getAttendance({ duty_date: today }),
          emergencyService.getAlerts({ status: 'PENDING' }),
          incidentService.getIncidents({ status: 'SUBMITTED' }),
          requestService.getRequests({ status: 'SUBMITTED' }),
        ]);

        const toList = (res) => {
          if (res.status !== 'fulfilled') return [];
          const val = res.value?.results || res.value;
          return Array.isArray(val) ? val : [];
        };

        const guards = toList(guardsRes);
        const clients = toList(clientsRes);
        const sites = toList(sitesRes);
        const allSchedules = toList(schedulesRes);
        const attendance = toList(attendanceRes);
        const alerts = toList(alertsRes);
        const incidents = toList(incidentsRes);
        const requests = toList(requestsRes);

        const activeGuards = guards.filter((g) => g.is_active !== false).length;
        const todaySchedules = allSchedules.filter(
          (s) => s.duty_date === today && s.status !== 'CANCELLED'
        );

        setStats({
          totalGuards: guards.length,
          activeGuards,
          totalClients: clients.length,
          totalSites: sites.length,
          scheduledDuties: todaySchedules.length,
          todayAttendance: attendance.length,
          pendingAlerts: alerts.length,
          pendingIncidents: incidents.length,
          pendingRequests: requests.length,
        });

        setWeeklyBars(buildWeeklyScheduleBars(allSchedules));
        setUrgentAlerts(alerts.slice(0, 5));
        setRecentIncidents(incidents.slice(0, 5));
        setPendingRequests(requests.slice(0, 5));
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
        <Navbar title="Dashboard" />
        <LoadingSpinner message="Loading live operations telemetry..." />
      </>
    );
  }

  const attendancePct =
    stats.scheduledDuties > 0
      ? Math.round((stats.todayAttendance / stats.scheduledDuties) * 100)
      : 0;

  return (
    <>
      <Navbar title="Operations Command Center" />
      <div className="content-body">
        <div className="dashboard-header">
          <div>
            <h1 className="dashboard-heading">Dashboard</h1>
            <p className="dashboard-subheading">
              Monitor guards, client sites, duty schedules, attendance, and live alerts.
            </p>
          </div>
          <div className="dashboard-actions">
            <button className="btn btn-primary" onClick={() => navigate('/admin/schedules')}>
              <CalendarPlus size={16} />
              Assign Duty
            </button>
            <button className="btn btn-secondary" onClick={() => navigate('/admin/attendance')}>
              <Clock size={16} />
              Attendance Log
            </button>
          </div>
        </div>

        {stats.pendingAlerts > 0 && (
          <div
            className="alert alert-danger"
            style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap', cursor: 'pointer' }}
            onClick={() => navigate('/admin/emergency')}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
              <AlertOctagon size={18} />
              <strong>Attention:</strong> {stats.pendingAlerts} pending emergency alert(s) require immediate response.
            </span>
            <button className="btn btn-sm btn-danger">Open Emergency Alerts</button>
          </div>
        )}

        {/* Primary KPI Row */}
        <div className="stats-grid">
          <StatCard
            variant="hero"
            label="Total Guards"
            value={stats.totalGuards}
            subtitle={`${stats.activeGuards} active personnel`}
            onClick={() => navigate('/admin/guards')}
          />
          <StatCard
            label="Client Organizations"
            value={stats.totalClients}
            subtitle={`${stats.totalSites} monitored sites`}
            onClick={() => navigate('/admin/clients')}
          />
          <StatCard
            label="Today's Scheduled Duties"
            value={stats.scheduledDuties}
            subtitle="Active shifts today"
            onClick={() => navigate('/admin/schedules')}
          />
          <StatCard
            label="Today's Check-ins"
            value={stats.todayAttendance}
            subtitle={`${attendancePct}% attendance rate`}
            onClick={() => navigate('/admin/attendance')}
          />
        </div>

        {/* Operations Queue Strip */}
        <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
          <StatCard
            label="Pending Emergency Alerts"
            value={stats.pendingAlerts}
            subtitle={stats.pendingAlerts > 0 ? 'Requires action' : 'All clear'}
            onClick={() => navigate('/admin/emergency')}
          />
          <StatCard
            label="Reported Incidents"
            value={stats.pendingIncidents}
            subtitle="Awaiting review"
            onClick={() => navigate('/admin/incidents')}
          />
          <StatCard
            label="Pending Guard Requests"
            value={stats.pendingRequests}
            subtitle="Awaiting response"
            onClick={() => navigate('/admin/requests')}
          />
        </div>

        {/* Analytics Row */}
        <div className="dashboard-grid-2">
          <div className="card" style={{ marginBottom: 0 }}>
            <div className="card-header">
              <h2 className="card-title">Weekly Duty Schedule Analytics</h2>
              <button className="btn btn-secondary btn-sm" onClick={() => navigate('/admin/schedules')}>
                Manage Schedules
              </button>
            </div>
            <AnalyticsBarChart items={weeklyBars} />
          </div>

          <div className="card" style={{ marginBottom: 0 }}>
            <div className="card-header">
              <h2 className="card-title">Today's Attendance Rate</h2>
              <button className="btn btn-secondary btn-sm" onClick={() => navigate('/admin/attendance')}>
                View Details
              </button>
            </div>
            <CompletionGauge
              percentage={attendancePct}
              centerLabel="Checked In Today"
              legend={[
                { label: 'Checked In', value: stats.todayAttendance, color: '#14532d' },
                { label: 'Scheduled', value: stats.scheduledDuties, color: '#10b981' },
              ]}
            />
          </div>
        </div>

        {/* Recent Alerts, Incidents, and Requests */}
        <div className="dashboard-grid-equal" style={{ marginTop: '24px' }}>
          <div className="card" style={{ marginBottom: 0 }}>
            <div className="card-header">
              <h2 className="card-title" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                <AlertOctagon size={18} color="#dc2626" /> Recent Emergency Alerts
              </h2>
              <button className="btn btn-secondary btn-sm" onClick={() => navigate('/admin/emergency')}>
                View All
              </button>
            </div>
            {urgentAlerts.length === 0 ? (
              <EmptyState title="No pending alerts" message="All emergency alerts have been handled." />
            ) : (
              <div className="table-responsive">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Guard</th>
                      <th>Site</th>
                      <th>Time</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {urgentAlerts.map((alert) => (
                      <tr key={alert.id} onClick={() => navigate('/admin/emergency')} style={{ cursor: 'pointer' }}>
                        <td style={{ fontWeight: 600 }}>{alert.guard_name || `Guard #${alert.guard}`}</td>
                        <td>{alert.site_name || '-'}</td>
                        <td>{formatDateTime(alert.alert_timestamp || alert.created_at)}</td>
                        <td><StatusBadge status={alert.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="card" style={{ marginBottom: 0 }}>
            <div className="card-header">
              <h2 className="card-title" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                <AlertTriangle size={18} color="#d97706" /> Open Incidents & Requests
              </h2>
              <button className="btn btn-secondary btn-sm" onClick={() => navigate('/admin/incidents')}>
                Review
              </button>
            </div>
            {recentIncidents.length === 0 && pendingRequests.length === 0 ? (
              <EmptyState title="Queue clear" message="No open incidents or guard requests pending." />
            ) : (
              <div className="table-responsive">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Type</th>
                      <th>Title</th>
                      <th>Guard</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentIncidents.slice(0, 3).map((inc) => (
                      <tr key={`inc-${inc.id}`} onClick={() => navigate('/admin/incidents')} style={{ cursor: 'pointer' }}>
                        <td><span className="badge badge-warning">Incident</span></td>
                        <td style={{ fontWeight: 600 }}>{inc.title}</td>
                        <td>{inc.guard_name || `Guard #${inc.guard}`}</td>
                        <td><StatusBadge status={inc.status} /></td>
                      </tr>
                    ))}
                    {pendingRequests.slice(0, 3).map((req) => (
                      <tr key={`req-${req.id}`} onClick={() => navigate('/admin/requests')} style={{ cursor: 'pointer' }}>
                        <td>
                          <span className="badge badge-info" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                            <FileText size={11} /> Request
                          </span>
                        </td>
                        <td style={{ fontWeight: 600 }}>{req.title}</td>
                        <td>{req.guard_name || `Guard #${req.guard}`}</td>
                        <td><StatusBadge status={req.status} /></td>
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
