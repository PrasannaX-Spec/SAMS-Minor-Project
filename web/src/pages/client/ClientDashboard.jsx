import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertOctagon, AlertTriangle, CalendarDays, Users } from 'lucide-react';
import Navbar from '../../components/Navbar';
import {
  AnalyticsBarChart,
  CompletionGauge,
  EmptyState,
  LoadingSpinner,
  StatCard,
} from '../../components/UIComponents';
import StatusBadge from '../../components/StatusBadge';
import { clientService } from '../../services/clientService';
import { scheduleService } from '../../services/scheduleService';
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

const ClientDashboard = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    mySitesCount: 0,
    assignedGuardsCount: 0,
    todaySchedules: 0,
    emergencyAlerts: 0,
    openIncidents: 0,
    openRequests: 0,
    resolvedTotal: 0,
    totalReports: 0,
  });
  const [weeklyBars, setWeeklyBars] = useState([]);
  const [recentAlerts, setRecentAlerts] = useState([]);
  const [recentIncidents, setRecentIncidents] = useState([]);

  useEffect(() => {
    const fetchClientDashboard = async () => {
      setLoading(true);
      try {
        const today = new Date().toISOString().split('T')[0];

        const [sitesRes, guardsRes, schedulesRes, alertsRes, incidentsRes, requestsRes] =
          await Promise.allSettled([
            clientService.getMySites(),
            clientService.getMyGuards(),
            scheduleService.getSchedules(),
            emergencyService.getAlerts(),
            incidentService.getIncidents(),
            requestService.getRequests(),
          ]);

        const toList = (res) => {
          if (res.status !== 'fulfilled') return [];
          const val = res.value?.results || res.value;
          return Array.isArray(val) ? val : [];
        };

        const sites = toList(sitesRes);
        const guards = toList(guardsRes);
        const allSchedules = toList(schedulesRes);
        const alerts = toList(alertsRes);
        const incidents = toList(incidentsRes);
        const requests = toList(requestsRes);

        const todayShifts = allSchedules.filter(
          (s) => s.duty_date === today && s.status !== 'CANCELLED'
        );
        const allReports = [...alerts, ...incidents, ...requests];
        const resolvedCount = allReports.filter((r) => r.status === 'RESOLVED').length;

        setStats({
          mySitesCount: sites.length,
          assignedGuardsCount: guards.length,
          todaySchedules: todayShifts.length,
          emergencyAlerts: alerts.filter((a) => a.status !== 'RESOLVED').length,
          openIncidents: incidents.filter((i) => i.status !== 'RESOLVED').length,
          openRequests: requests.filter((r) => r.status !== 'RESOLVED').length,
          resolvedTotal: resolvedCount,
          totalReports: allReports.length,
        });

        setWeeklyBars(buildWeeklyScheduleBars(allSchedules));
        setRecentAlerts(alerts.slice(0, 5));
        setRecentIncidents(incidents.slice(0, 5));
      } catch (err) {
        console.error('Error fetching client dashboard:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchClientDashboard();
  }, []);

  if (loading) {
    return (
      <>
        <Navbar title="Facility Security Overview" />
        <LoadingSpinner message="Retrieving your site security telemetry..." />
      </>
    );
  }

  const resolutionPct =
    stats.totalReports > 0
      ? Math.round((stats.resolvedTotal / stats.totalReports) * 100)
      : 100;

  return (
    <>
      <Navbar title="Facility Security Overview" />
      <div className="content-body">
        <div className="dashboard-header">
          <div>
            <h1 className="dashboard-heading">Client Security Center</h1>
            <p className="dashboard-subheading">
              Real-time monitoring for your contracted sites, assigned guards, and incident logs.
            </p>
          </div>
          <div className="dashboard-actions">
            <button className="btn btn-primary" onClick={() => navigate('/client/schedules')}>
              <CalendarDays size={16} />
              View Schedules
            </button>
            <button className="btn btn-secondary" onClick={() => navigate('/client/guards')}>
              <Users size={16} />
              Assigned Guards
            </button>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="stats-grid">
          <StatCard
            variant="hero"
            label="Monitored Sites"
            value={stats.mySitesCount}
            subtitle="Active client locations"
          />
          <StatCard
            label="Assigned Guards"
            value={stats.assignedGuardsCount}
            subtitle="Deployed to your sites"
            onClick={() => navigate('/client/guards')}
          />
          <StatCard
            label="Today's On-Duty Shifts"
            value={stats.todaySchedules}
            subtitle="Scheduled today"
            onClick={() => navigate('/client/schedules')}
          />
          <StatCard
            label="Open Alerts & Incidents"
            value={stats.emergencyAlerts + stats.openIncidents}
            subtitle={`${stats.openRequests} open request(s)`}
            onClick={() => navigate('/client/emergency')}
          />
        </div>

        {/* Analytics Row */}
        <div className="dashboard-grid-2">
          <div className="card" style={{ marginBottom: 0 }}>
            <div className="card-header">
              <h2 className="card-title">Site Duty Coverage (Last 7 Days)</h2>
              <button className="btn btn-secondary btn-sm" onClick={() => navigate('/client/schedules')}>
                Full Schedule
              </button>
            </div>
            <AnalyticsBarChart items={weeklyBars} />
          </div>

          <div className="card" style={{ marginBottom: 0 }}>
            <div className="card-header">
              <h2 className="card-title">Issue Resolution Rate</h2>
              <button className="btn btn-secondary btn-sm" onClick={() => navigate('/client/incidents')}>
                Incidents
              </button>
            </div>
            <CompletionGauge
              percentage={resolutionPct}
              centerLabel="Resolved"
              legend={[
                { label: 'Resolved', value: stats.resolvedTotal, color: '#14532d' },
                { label: 'Total Reports', value: stats.totalReports, color: '#10b981' },
              ]}
            />
          </div>
        </div>

        {/* Emergency & Incident monitoring widgets */}
        <div className="dashboard-grid-equal" style={{ marginTop: '24px' }}>
          <div className="card" style={{ marginBottom: 0 }}>
            <div className="card-header">
              <h2 className="card-title" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                <AlertOctagon size={18} color="#dc2626" /> Site Emergency Alerts
              </h2>
              <button className="btn btn-secondary btn-sm" onClick={() => navigate('/client/emergency')}>
                View Alerts
              </button>
            </div>
            {recentAlerts.length === 0 ? (
              <EmptyState title="No emergency alerts" message="No emergency alerts reported on your facilities." />
            ) : (
              <div className="table-responsive">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Time</th>
                      <th>Site</th>
                      <th>Guard</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentAlerts.map((alert) => (
                      <tr key={alert.id}>
                        <td>{formatDateTime(alert.alert_timestamp || alert.created_at)}</td>
                        <td style={{ fontWeight: 600 }}>{alert.site_name || '-'}</td>
                        <td>{alert.guard_name || `Guard #${alert.guard}`}</td>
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
                <AlertTriangle size={18} color="#d97706" /> Recent Incidents
              </h2>
              <button className="btn btn-secondary btn-sm" onClick={() => navigate('/client/incidents')}>
                View Incidents
              </button>
            </div>
            {recentIncidents.length === 0 ? (
              <EmptyState title="No incidents reported" message="No security incidents logged for your sites." />
            ) : (
              <div className="table-responsive">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Title</th>
                      <th>Site</th>
                      <th>Reported</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentIncidents.map((inc) => (
                      <tr key={inc.id}>
                        <td style={{ fontWeight: 600 }}>{inc.title}</td>
                        <td>{inc.site_name || '-'}</td>
                        <td>{formatDateTime(inc.incident_timestamp || inc.created_at)}</td>
                        <td><StatusBadge status={inc.status} /></td>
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

export default ClientDashboard;
