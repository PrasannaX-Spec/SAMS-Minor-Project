import React, { useState, useEffect } from 'react';
import { RefreshCw } from 'lucide-react';
import Navbar from '../../components/Navbar';
import { LoadingSpinner, EmptyState, Modal } from '../../components/UIComponents';
import StatusBadge from '../../components/StatusBadge';
import { requestService } from '../../services/requestService';
import { extractApiError } from '../../utils/validators';
import { formatDateTime } from '../../utils/formatters';

const RequestManagement = () => {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Status Filter
  const [statusFilter, setStatusFilter] = useState('');

  // Response Modal
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [isResponseModalOpen, setIsResponseModalOpen] = useState(false);
  const [adminResponse, setAdminResponse] = useState('');
  const [newStatus, setNewStatus] = useState('RESPONDED');
  const [submitting, setSubmitting] = useState(false);

  const fetchRequests = async () => {
    setLoading(true);
    try {
      const params = {};
      if (statusFilter) params.status = statusFilter;
      const data = await requestService.getRequests(params);
      setRequests(Array.isArray(data) ? data : data.results || []);
    } catch (err) {
      setError(extractApiError(err, 'Failed to fetch guard requests'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, [statusFilter]);

  const openResponseModal = (req) => {
    setSelectedRequest(req);
    setAdminResponse(req.admin_response || '');
    setNewStatus(req.status === 'SUBMITTED' ? 'RESPONDED' : req.status);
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
      await requestService.respondToRequest(selectedRequest.id, {
        admin_response: adminResponse,
        status: newStatus,
      });
      setSuccess(`Request #${selectedRequest.id} response recorded.`);
      setIsResponseModalOpen(false);
      fetchRequests();
    } catch (err) {
      setError(extractApiError(err, 'Failed to update request'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Navbar title="Guard Service Requests" />
      <div className="content-body">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <div>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 700 }}>Guard Requests</h2>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
              Equipment, schedule adjustments, or site support requests raised by guards.
            </p>
          </div>
          <button className="btn btn-secondary btn-sm" onClick={fetchRequests} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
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
              <option value="">All Requests</option>
              <option value="SUBMITTED">SUBMITTED (Pending)</option>
              <option value="RESPONDED">RESPONDED</option>
              <option value="RESOLVED">RESOLVED</option>
            </select>
          </div>
        </div>

        <div className="card">
          {loading ? (
            <LoadingSpinner message="Loading guard requests..." />
          ) : requests.length === 0 ? (
            <EmptyState title="No requests found" message="No guard requests matching current status." />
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
                  {requests.map((req) => {
                    const guardName = req.guard_name || req.guard?.full_name || `Guard #${req.guard?.id || req.guard}`;
                    const siteName = req.site_name || req.site?.site_name || req.site?.name || '-';

                    return (
                      <tr key={req.id}>
                        <td><strong>#{req.id}</strong></td>
                        <td>{formatDateTime(req.created_at)}</td>
                        <td>
                          <strong>{req.title}</strong>
                          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '4px', maxWidth: '300px' }}>
                            {req.description}
                          </div>
                        </td>
                        <td>{guardName}</td>
                        <td>{siteName}</td>
                        <td>
                          <StatusBadge status={req.status} />
                        </td>
                        <td style={{ maxWidth: '200px' }}>
                          {req.admin_response ? (
                            <span style={{ fontSize: '0.85rem', color: '#065f46' }}>{req.admin_response}</span>
                          ) : (
                            <em style={{ color: 'var(--text-muted)' }}>Pending response</em>
                          )}
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          <button
                            className="btn btn-secondary btn-sm"
                            onClick={() => openResponseModal(req)}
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
      {selectedRequest && (
        <Modal
          isOpen={isResponseModalOpen}
          title={`Respond to Request #${selectedRequest.id}: ${selectedRequest.title}`}
          onClose={() => setIsResponseModalOpen(false)}
        >
          <div style={{ marginBottom: '16px', background: '#f8fafc', padding: '12px', borderRadius: '6px' }}>
            <p><strong>Guard:</strong> {selectedRequest.guard_name || selectedRequest.guard?.full_name || '-'}</p>
            <p><strong>Site:</strong> {selectedRequest.site_name || selectedRequest.site?.site_name || selectedRequest.site?.name || '-'}</p>
            <p style={{ marginTop: '8px' }}><strong>Details:</strong> {selectedRequest.description}</p>
          </div>

          <form onSubmit={handleResponseSubmit}>
            <div className="form-group">
              <label className="form-label">Request Status *</label>
              <select
                className="form-control"
                value={newStatus}
                onChange={(e) => setNewStatus(e.target.value)}
                required
              >
                <option value="SUBMITTED">SUBMITTED</option>
                <option value="RESPONDED">RESPONDED (In Review / Approved)</option>
                <option value="RESOLVED">RESOLVED (Completed)</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Admin Response *</label>
              <textarea
                className="form-control"
                rows={4}
                value={adminResponse}
                onChange={(e) => setAdminResponse(e.target.value)}
                placeholder="Enter response, feedback, or resolution details..."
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

export default RequestManagement;
