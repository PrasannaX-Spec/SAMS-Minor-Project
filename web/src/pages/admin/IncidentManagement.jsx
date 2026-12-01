import React, { useState, useEffect } from 'react';
import { RefreshCw } from 'lucide-react';
import Navbar from '../../components/Navbar';
import { LoadingSpinner, EmptyState, Modal } from '../../components/UIComponents';
import StatusBadge from '../../components/StatusBadge';
import { incidentService } from '../../services/incidentService';
import { extractApiError } from '../../utils/validators';
import { formatDateTime } from '../../utils/formatters';

const IncidentManagement = () => {
  const [incidents, setIncidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Status Filter
  const [statusFilter, setStatusFilter] = useState('');

  // Response Modal
  const [selectedIncident, setSelectedIncident] = useState(null);
  const [isResponseModalOpen, setIsResponseModalOpen] = useState(false);
  const [adminResponse, setAdminResponse] = useState('');
  const [newStatus, setNewStatus] = useState('RESPONDED');
  const [submitting, setSubmitting] = useState(false);

  const fetchIncidents = async () => {
    setLoading(true);
    try {
      const params = {};
      if (statusFilter) params.status = statusFilter;
      const data = await incidentService.getIncidents(params);
      setIncidents(Array.isArray(data) ? data : data.results || []);
    } catch (err) {
      setError(extractApiError(err, 'Failed to fetch incident reports'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchIncidents();
  }, [statusFilter]);

  const openResponseModal = (incident) => {
    setSelectedIncident(incident);
    setAdminResponse(incident.admin_response || '');
    setNewStatus(incident.status === 'SUBMITTED' ? 'RESPONDED' : incident.status);
    setError('');
    setIsResponseModalOpen(true);
  };

  const handleResponseSubmit = async (e) => {
    e.preventDefault();
    if (!adminResponse.trim()) {
      setError('Please enter a response message.');
      return;
    }

    setSubmitting(true);
    setError('');
    setSuccess('');
    try {
      await incidentService.respondToIncident(selectedIncident.id, {
        admin_response: adminResponse,
        status: newStatus,
      });
      setSuccess(`Incident #${selectedIncident.id} response recorded.`);
      setIsResponseModalOpen(false);
      fetchIncidents();
    } catch (err) {
      setError(extractApiError(err, 'Failed to update incident'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Navbar title="Incident Reporting & Management" />
      <div className="content-body">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <div>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 700 }}>Security Incidents</h2>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
              Field incidents filed by on-duty guards across client properties.
            </p>
          </div>
          <button className="btn btn-secondary btn-sm" onClick={fetchIncidents} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <RefreshCw size={14} /> Refresh
          </button>
        </div>

        {error && <div className="alert alert-danger">{error}</div>}
        {success && <div className="alert alert-success">{success}</div>}

        {/* Filter Bar */}
        <div className="filter-bar">
          <div className="filter-item">
            <label className="form-label">Filter by Status</label>
            <select
              className="form-control"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">All Incidents</option>
              <option value="SUBMITTED">SUBMITTED (Pending Review)</option>
              <option value="RESPONDED">RESPONDED</option>
              <option value="RESOLVED">RESOLVED</option>
            </select>
          </div>
        </div>

        <div className="card">
          {loading ? (
            <LoadingSpinner message="Loading reported incidents..." />
          ) : incidents.length === 0 ? (
            <EmptyState title="No incident reports" message="No incidents filed matching the filter." />
          ) : (
            <div className="table-responsive">
              <table className="table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Date / Time</th>
                    <th>Title</th>
                    <th>Guard</th>
                    <th>Site</th>
                    <th>Status</th>
                    <th>Admin Response</th>
                    <th style={{ textAlign: 'right' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {incidents.map((incident) => {
                    const guardName = incident.guard_name || incident.guard?.full_name || `Guard #${incident.guard?.id || incident.guard}`;
                    const siteName = incident.site_name || incident.site?.site_name || incident.site?.name || '-';

                    return (
                      <tr key={incident.id}>
                        <td><strong>#{incident.id}</strong></td>
                        <td>{formatDateTime(incident.created_at)}</td>
                        <td>
                          <strong>{incident.title}</strong>
                          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '4px', maxWidth: '300px' }}>
                            {incident.description}
                          </div>
                        </td>
                        <td>{guardName}</td>
                        <td>{siteName}</td>
                        <td>
                          <StatusBadge status={incident.status} />
                        </td>
                        <td style={{ maxWidth: '200px' }}>
                          {incident.admin_response ? (
                            <span style={{ fontSize: '0.85rem', color: '#065f46' }}>{incident.admin_response}</span>
                          ) : (
                            <em style={{ color: 'var(--text-muted)' }}>Pending response</em>
                          )}
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          <button
                            className="btn btn-secondary btn-sm"
                            onClick={() => openResponseModal(incident)}
                          >
                            Respond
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
      {selectedIncident && (
        <Modal
          isOpen={isResponseModalOpen}
          title={`Respond to Incident #${selectedIncident.id}: ${selectedIncident.title}`}
          onClose={() => setIsResponseModalOpen(false)}
        >
          <div style={{ marginBottom: '16px', background: '#f8fafc', padding: '12px', borderRadius: '6px' }}>
            <p><strong>Reported by:</strong> {selectedIncident.guard_name || selectedIncident.guard?.full_name || '-'}</p>
            <p><strong>Site:</strong> {selectedIncident.site_name || selectedIncident.site?.site_name || selectedIncident.site?.name || '-'}</p>
            <p style={{ marginTop: '8px' }}><strong>Details:</strong> {selectedIncident.description}</p>
          </div>

          <form onSubmit={handleResponseSubmit}>
            <div className="form-group">
              <label className="form-label">Incident Status *</label>
              <select
                className="form-control"
                value={newStatus}
                onChange={(e) => setNewStatus(e.target.value)}
                required
              >
                <option value="SUBMITTED">SUBMITTED</option>
                <option value="RESPONDED">RESPONDED (Action taken)</option>
                <option value="RESOLVED">RESOLVED (Closed)</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Admin Response *</label>
              <textarea
                className="form-control"
                rows={4}
                value={adminResponse}
                onChange={(e) => setAdminResponse(e.target.value)}
                placeholder="Enter directives, resolution notes, or instructions..."
                required
              />
            </div>

            <div className="modal-actions">
              <button type="button" className="btn btn-secondary" onClick={() => setIsResponseModalOpen(false)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={submitting}>
                {submitting ? 'Saving...' : 'Submit Response'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
};

export default IncidentManagement;
