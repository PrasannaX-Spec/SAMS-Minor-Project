import React, { useState, useEffect } from 'react';
import { RefreshCw } from 'lucide-react';
import Navbar from '../../components/Navbar';
import { LoadingSpinner, EmptyState } from '../../components/UIComponents';
import StatusBadge from '../../components/StatusBadge';
import { emergencyService } from '../../services/emergencyService';
import { extractApiError } from '../../utils/validators';
import { formatDateTime } from '../../utils/formatters';

const ClientEmergencyAlerts = () => {
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchAlerts = async () => {
    setLoading(true);
    try {
      const data = await emergencyService.getAlerts();
      setAlerts(Array.isArray(data) ? data : data.results || []);
    } catch (err) {
      setError(extractApiError(err, 'Failed to fetch site emergency alerts'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAlerts();
  }, []);

  return (
    <>
      <Navbar title="Emergency Alert Feed" />
      <div className="content-body">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <div>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 700 }}>Facility Emergency Alerts</h2>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
              Distress signals triggered by security personnel on your property, with verified agency dispatch directives.
            </p>
          </div>
          <button className="btn btn-secondary btn-sm" onClick={fetchAlerts} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <RefreshCw size={14} /> Refresh Feed
          </button>
        </div>

        {error && <div className="alert alert-danger">{error}</div>}

        <div className="card">
          {loading ? (
            <LoadingSpinner message="Querying emergency logs..." />
          ) : alerts.length === 0 ? (
            <EmptyState title="No active emergency alerts" message="No emergency incidents have been reported for your facilities." />
          ) : (
            <div className="table-responsive">
              <table className="table">
                <thead>
                  <tr>
                    <th>Time</th>
                    <th>Facility / Site</th>
                    <th>Reporting Guard</th>
                    <th>Alert Summary</th>
                    <th>Alert Status</th>
                    <th>Agency Action / Response</th>
                  </tr>
                </thead>
                <tbody>
                  {alerts.map((alert) => {
                    const guardName = alert.guard_name || alert.guard?.full_name || `Guard #${alert.guard?.id || alert.guard}`;
                    const siteName = alert.site_name || alert.site?.site_name || alert.site?.name || `Site #${alert.site?.id || alert.site}`;

                    return (
                      <tr key={alert.id} style={{ backgroundColor: alert.status === 'PENDING' ? '#fef2f2' : 'inherit' }}>
                        <td>{formatDateTime(alert.created_at || alert.timestamp)}</td>
                        <td><strong>{siteName}</strong></td>
                        <td>{guardName}</td>
                        <td style={{ maxWidth: '240px' }}>{alert.description || 'Emergency Triggered'}</td>
                        <td>
                          <StatusBadge status={alert.status} />
                        </td>
                        <td style={{ maxWidth: '280px' }}>
                          {alert.admin_response ? (
                            <div style={{ background: '#ecfdf5', color: '#065f46', padding: '6px 10px', borderRadius: '4px', fontSize: '0.85rem' }}>
                              <strong>Directive:</strong> {alert.admin_response}
                            </div>
                          ) : (
                            <em style={{ color: 'var(--text-muted)' }}>Response being dispatched</em>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </>
  );
};

export default ClientEmergencyAlerts;
