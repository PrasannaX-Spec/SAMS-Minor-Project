import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertOctagon,
  AlertTriangle,
  Building2,
  CalendarDays,
  FileText,
  Users,
} from 'lucide-react';
import Navbar from '../../components/Navbar';
import { StatCard, LoadingSpinner, EmptyState } from '../../components/UIComponents';
import StatusBadge from '../../components/StatusBadge';
import { clientService } from '../../services/clientService';
import { scheduleService } from '../../services/scheduleService';
import { emergencyService } from '../../services/emergencyService';
import { incidentService } from '../../services/incidentService';
import { requestService } from '../../services/requestService';
import { formatDateTime } from '../../utils/formatters';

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
  });
  const [recentAlerts, setRecentAlerts] = useState([]);
  const [recentIncidents, setRecentIncidents] = useState([]);

  useEffect(() => {
    const fetchClientDashboard = async () => {
      setLoading(true);
      try {
        const today = new Date().toISOString().split('T')[0];

        // Client endpoints automatically scope to client's own records via backend authorization
        const [sitesRes, guardsRes, schedulesRes, alertsRes, incidentsRes, requestsRes] =
          await Promise.allSettled([
            clientService.getMySites(),
            clientService.getMyGuards(),
            scheduleService.getSchedules({ duty_date: today }),
            emergencyService.getAlerts(),
            incidentService.getIncidents(),
            requestService.getRequests(),
          ]);

        const sites = sitesRes.status === 'fulfilled' ? (sitesRes.value.results || sitesRes.value) : [];
        const guards = guardsRes.status === 'fulfilled' ? (guardsRes.value.results || guardsRes.value) : [];
        const schedules = schedulesRes.status === 'fulfilled' ? (schedulesRes.value.results || schedulesRes.value) : [];
        const alerts = alertsRes.status === 'fulfilled' ? (alertsRes.value.results || alertsRes.value) : [];
        const incidents = incidentsRes.status === 'fulfilled' ? (incidentsRes.value.results || incidentsRes.value) : [];
        const requests = requestsRes.status === 'fulfilled' ? (requestsRes.value.results || requestsRes.value) : [];

        const alertList = Array.isArray(alerts) ? alerts : [];
        const incidentList = Array.isArray(incidents) ? incidents : [];

        setStats({
          mySitesCount: Array.isArray(sites) ? sites.length : 0,
          assignedGuardsCount: Array.isArray(guards) ? guards.length : 0,
          todaySchedules: Array.isArray(schedules) ? schedules.length : 0,
          emergencyAlerts: alertList.filter((a) => a.status !== 'RESOLVED').length,
          openIncidents: incidentList.filter((i) => i.status !== 'RESOLVED').length,
          openRequests: Array.isArray(requests) ? requests.filter((r) => r.status !== 'RESOLVED').length : 0,
        });

        setRecentAlerts(alertList.slice(0, 5));
        setRecentIncidents(incidentList.slice(0, 5));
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
        <Navbar title="Client Security Portal" />
        <LoadingSpinner message="Retrieving your site security telemetry..." />
      </>
    );
  }

  return (
    <>
      <Navbar title="Facility Security Overview" />
      <div className="content-body">
        <div style={{ marginBottom: '24px' }}>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700 }}>Client Security Center</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
            Real-time status monitoring for your contracted physical facilities and security personnel.
          </p>
        </div>

        {/* Stats Grid */}
        <div className="stats-grid">
          <StatCard
            label="Monitored Sites"
            value={stats.mySitesCount}
            icon={<Building2 size={24} />}
          />
          <StatCard
            label="Assigned Guards"
            value={stats.assignedGuardsCount}
            icon={<Users size={24} />}
            onClick={() => navigate('/client/guards')}
          />
          <StatCard
            label="Today's On-Duty Shifts"
            value={stats.todaySchedules}
            icon={<CalendarDays size={24} />}
            onClick={() => navigate('/client/schedules')}
          />
          <StatCard
            label="Active Emergency Alerts"
            value={stats.emergencyAlerts}
            icon={<AlertOctagon size={24} />}
            onClick={() => navigate('/client/emergency')}
          />
          <StatCard
            label="Open Incidents"
            value={stats.openIncidents}
            icon={<AlertTriangle size={24} />}
            onClick={() => navigate('/client/incidents')}
          />
          <StatCard
            label="Active Requests"
            value={stats.openRequests}
            icon={<FileText size={24} />}
            onClick={() => navigate('/client/requests')}
          />
        </div>

        {/* Emergency & Incident monitoring widgets */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(420px, 1fr))', gap: '24px' }}>
          <div className="card">
            <div className="card-header">
              <h2 className="card-title" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                <AlertOctagon size={18} /> Site Emergency Alerts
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
                      <th>Status</th>
                      <th>Agency Response</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentAlerts.map((alert) => (
                      <tr key={alert.id}>
                        <td>{formatDateTime(alert.created_at || alert.timestamp)}</td>
                        <td>{alert.site_name || alert.site?.name || `Site #${alert.site}`}</td>
                        <td><StatusBadge status={alert.status} /></td>
                        <td style={{ maxWidth: '180px' }}>
                          {alert.admin_response ? (
                            <span style={{ color: '#065f46', fontSize: '0.85rem' }}>{alert.admin_response}</span>
                          ) : (
                            <em style={{ color: 'var(--text-muted)' }}>Response in progress</em>
                          )}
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
                <AlertTriangle size={18} /> Facility Incidents
              </h2>
              <button className="btn btn-secondary btn-sm" onClick={() => navigate('/client/incidents')}>
                View All
              </button>
            </div>
            {recentIncidents.length === 0 ? (
              <EmptyState title="No open incidents" message="No safety or security incidents logged." />
            ) : (
              <div className="table-responsive">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Title</th>
                      <th>Site</th>
                      <th>Status</th>
                      <th>Agency Response</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentIncidents.map((inc) => (
                      <tr key={inc.id}>
                        <td><strong>{inc.title}</strong></td>
                        <td>{inc.site_name || inc.site?.name || '-'}</td>
                        <td><StatusBadge status={inc.status} /></td>
                        <td style={{ maxWidth: '180px' }}>
                          {inc.admin_response ? (
                            <span style={{ color: '#065f46', fontSize: '0.85rem' }}>{inc.admin_response}</span>
                          ) : (
                            <em style={{ color: 'var(--text-muted)' }}>Under review</em>
                          )}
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

export default ClientDashboard;
