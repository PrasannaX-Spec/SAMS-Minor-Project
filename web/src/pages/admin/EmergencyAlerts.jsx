import React, { useState, useEffect } from 'react';
import { RefreshCw } from 'lucide-react';
import Navbar from '../../components/Navbar';
import { LoadingSpinner, EmptyState, Modal } from '../../components/UIComponents';
import StatusBadge from '../../components/StatusBadge';
import { emergencyService } from '../../services/emergencyService';
import { extractApiError } from '../../utils/validators';
import { formatDateTime } from '../../utils/formatters';

const EmergencyAlerts = () => {
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Status Filter
  const [statusFilter, setStatusFilter] = useState('');

  // Response Modal
  const [selectedAlert, setSelectedAlert] = useState(null);
  const [isResponseModalOpen, setIsResponseModalOpen] = useState(false);
  const [adminResponse, setAdminResponse] = useState('');
  const [newStatus, setNewStatus] = useState('ACKNOWLEDGED');
  const [submitting, setSubmitting] = useState(false);

  const fetchAlerts = async () => {
    setLoading(true);
    try {
      const params = {};
      if (statusFilter) params.status = statusFilter;
      const data = await emergencyService.getAlerts(params);
      setAlerts(Array.isArray(data) ? data : data.results || []);
    } catch (err) {
      setError(extractApiError(err, 'Failed to fetch emergency alerts'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAlerts();
  }, [statusFilter]);

  const openResponseModal = (alert) => {
    setSelectedAlert(alert);
    setAdminResponse(alert.admin_response || '');
    setNewStatus(alert.status === 'PENDING' ? 'ACKNOWLEDGED' : alert.status);
    setError('');
    setIsResponseModalOpen(true);
  };

  const handleResponseSubmit = async (e) => {
    e.preventDefault();
    if (!adminResponse.trim()) {
      setError('Please provide an operational response for the guard and client.');
      return;
    }

    setSubmitting(true);
    setError('');
    setSuccess('');
    try {
      await emergencyService.respondToAlert(selectedAlert.id, {
        admin_response: adminResponse,
        status: newStatus,
      });
      setSuccess(`Emergency Alert #${selectedAlert.id} updated to ${newStatus}. Response dispatched.`);
      setIsResponseModalOpen(false);
      fetchAlerts();
    } catch (err) {
      setError(extractApiError(err, 'Failed to submit response'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Navbar title="Emergency Response Dispatch" />
      <div className="content-body">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <div>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 700 }}>Unified Emergency Alerts</h2>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
              Real-time emergency distress signals submitted by security guards on site. Single response pipeline.
            </p>
          </div>
          <button
            className="btn btn-secondary btn-sm"
            onClick={fetchAlerts}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
          >
            <RefreshCw size={14} /> Refresh Alerts
          </button>
        </div>

        {error && <div className="alert alert-danger">{error}</div>}
        {success && <div className="alert alert-success">{success}</div>}

        {/* Filter Bar */}
        <div className="filter-bar">
          <div className="filter-item">
            <label className="form-label">Filter by Alert Status</label>
            <select
              className="form-control"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">All Alerts (Pending, Acknowledged, Resolved)</option>
              <option value="PENDING">PENDING (Action Required)</option>
              <option value="ACKNOWLEDGED">ACKNOWLEDGED</option>
              <option value="RESOLVED">RESOLVED</option>
            </select>
          </div>
        </div>

        <div className="card">
          {loading ? (
            <LoadingSpinner message="Scanning active emergency channels..." />
          ) : alerts.length === 0 ? (
            <EmptyState title="No emergency alerts" message="No emergency alerts recorded matching the criteria." />
          ) : (
            <div className="table-responsive">
              <table className="table">
                <thead>
                  <tr>
                    <th>Alert ID</th>
                    <th>Timestamp</th>
                    <th>Guard</th>
                    <th>Client / Site</th>
                    <th>GPS Coordinates</th>
                    <th>Description</th>
                    <th>Status</th>
                    <th>Admin Response</th>
                    <th style={{ textAlign: 'right' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {alerts.map((alert) => {
                    const guardName =
                      alert.guard_name ||
                      (alert.guard?.user?.first_name
                        ? `${alert.guard.user.first_name} ${alert.guard.user.last_name || ''}`.trim()
                        : `Guard #${alert.guard?.id || alert.guard}`);
                    const siteName = alert.site_name || alert.site?.site_name || alert.site?.name || `Site #${alert.site?.id || alert.site}`;
                    const clientName = alert.client_name || alert.site?.client?.company_name || '';

                    return (
                      <tr key={alert.id} style={{ backgroundColor: alert.status === 'PENDING' ? '#fef2f2' : 'inherit' }}>
                        <td><strong>#{alert.id}</strong></td>
                        <td>{formatDateTime(alert.created_at || alert.timestamp)}</td>
                        <td>{guardName}</td>
                        <td>
                          <strong>{siteName}</strong>
                          {clientName && <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{clientName}</div>}
                        </td>
                        <td>
                          {alert.latitude && alert.longitude ? (
                            <code>{alert.latitude}, {alert.longitude}</code>
                          ) : (
                            <span style={{ color: 'var(--text-muted)' }}>Unavailable</span>
                          )}
                        </td>
                        <td style={{ maxWidth: '240px' }}>{alert.description || 'Emergency Triggered'}</td>
                        <td>
                          <StatusBadge status={alert.status} />
                        </td>
                        <td style={{ maxWidth: '200px' }}>
                          {alert.admin_response ? (
                            <span style={{ color: '#065f46', fontSize: '0.85rem' }}>{alert.admin_response}</span>
                          ) : (
                            <em style={{ color: 'var(--text-muted)' }}>Awaiting Response</em>
                          )}
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          <button
                            className={`btn btn-sm ${alert.status === 'PENDING' ? 'btn-danger' : 'btn-secondary'}`}
                            onClick={() => openResponseModal(alert)}
                          >
                            {alert.status === 'PENDING' ? 'Respond' : 'Update'}
                          </button>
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

      {/* Response Modal */}
      {selectedAlert && (
        <Modal
          isOpen={isResponseModalOpen}
          title={`Respond to Emergency Alert #${selectedAlert.id}`}
          onClose={() => setIsResponseModalOpen(false)}
        >
          <div style={{ marginBottom: '16px', background: '#f8fafc', padding: '12px', borderRadius: '6px' }}>
            <p><strong>Guard:</strong> {selectedAlert.guard_name || selectedAlert.guard?.full_name || `#${selectedAlert.guard}`}</p>
            <p><strong>Site:</strong> {selectedAlert.site_name || selectedAlert.site?.name || '-'}</p>
            <p><strong>Time:</strong> {formatDateTime(selectedAlert.created_at || selectedAlert.timestamp)}</p>
            {selectedAlert.description && <p><strong>Note:</strong> {selectedAlert.description}</p>}
          </div>

          <form onSubmit={handleResponseSubmit}>
            <div className="form-group">
              <label className="form-label">Alert Status *</label>
              <select
                className="form-control"
                value={newStatus}
                onChange={(e) => setNewStatus(e.target.value)}
                required
              >
                <option value="PENDING">PENDING</option>
                <option value="ACKNOWLEDGED">ACKNOWLEDGED (Dispatched / In Progress)</option>
                <option value="RESOLVED">RESOLVED (Threat Cleared)</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Admin Response Directive *</label>
              <textarea
                className="form-control"
                rows={4}
                value={adminResponse}
                onChange={(e) => setAdminResponse(e.target.value)}
                placeholder="e.g. Police and supervisor dispatched to north gate. Stay in secure shelter."
                required
              />
              <small style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>
                This response will immediately notify the guard and be visible to the client.
              </small>
            </div>

            <div className="modal-actions">
              <button type="button" className="btn btn-secondary" onClick={() => setIsResponseModalOpen(false)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-danger" disabled={submitting}>
                {submitting ? 'Transmitting...' : 'Submit Response'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
};

export default EmergencyAlerts;
