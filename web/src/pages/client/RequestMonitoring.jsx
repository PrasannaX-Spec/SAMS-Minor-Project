import React, { useState, useEffect } from 'react';
import { RefreshCw } from 'lucide-react';
import Navbar from '../../components/Navbar';
import { LoadingSpinner, EmptyState } from '../../components/UIComponents';
import StatusBadge from '../../components/StatusBadge';
import { requestService } from '../../services/requestService';
import { extractApiError } from '../../utils/validators';
import { formatDateTime } from '../../utils/formatters';

const RequestMonitoring = () => {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchRequests = async () => {
    setLoading(true);
    try {
      const data = await requestService.getRequests();
      setRequests(Array.isArray(data) ? data : data.results || []);
    } catch (err) {
      setError(extractApiError(err, 'Failed to fetch request log'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, []);

  return (
    <>
      <Navbar title="Facility Service Requests" />
      <div className="content-body">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <div>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 700 }}>Guard Site Requests</h2>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
              Equipment, maintenance, and support requests requested for your facilities.
            </p>
          </div>
          <button className="btn btn-secondary btn-sm" onClick={fetchRequests} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <RefreshCw size={14} /> Refresh
          </button>
        </div>

        {error && <div className="alert alert-danger">{error}</div>}

        <div className="card">
          {loading ? (
            <LoadingSpinner message="Loading facility requests..." />
          ) : requests.length === 0 ? (
            <EmptyState title="No active requests" message="No service requests pending for your sites." />
          ) : (
            <div className="table-responsive">
              <table className="table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Facility</th>
                    <th>Request Title</th>
                    <th>Description</th>
                    <th>Status</th>
                    <th>Agency Decision / Response</th>
                  </tr>
                </thead>
                <tbody>
                  {requests.map((req) => (
                    <tr key={req.id}>
                      <td>{formatDateTime(req.created_at)}</td>
                      <td><strong>{req.site_name || req.site?.name || '-'}</strong></td>
                      <td><strong>{req.title}</strong></td>
                      <td style={{ maxWidth: '280px', color: 'var(--text-muted)' }}>{req.description}</td>
                      <td>
                        <StatusBadge status={req.status} />
                      </td>
                      <td style={{ maxWidth: '260px' }}>
                        {req.admin_response ? (
                          <div style={{ background: '#ecfdf5', color: '#065f46', padding: '6px 10px', borderRadius: '4px', fontSize: '0.85rem' }}>
                            {req.admin_response}
                          </div>
                        ) : (
                          <em style={{ color: 'var(--text-muted)' }}>Pending review</em>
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
    </>
  );
};

export default RequestMonitoring;
