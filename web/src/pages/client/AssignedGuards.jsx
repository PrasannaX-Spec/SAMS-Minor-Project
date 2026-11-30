import React, { useState, useEffect } from 'react';
import Navbar from '../../components/Navbar';
import { LoadingSpinner, EmptyState, Modal } from '../../components/UIComponents';
import StatusBadge from '../../components/StatusBadge';
import { clientService } from '../../services/clientService';
import { extractApiError } from '../../utils/validators';

const AssignedGuards = () => {
  const [guards, setGuards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedGuard, setSelectedGuard] = useState(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);

  useEffect(() => {
    const fetchAssignedGuards = async () => {
      setLoading(true);
      try {
        const data = await clientService.getMyGuards();
        setGuards(Array.isArray(data) ? data : data.results || []);
      } catch (err) {
        setError(extractApiError(err, 'Failed to fetch assigned guard roster'));
      } finally {
        setLoading(false);
      }
    };

    fetchAssignedGuards();
  }, []);

  const openDetails = (guard) => {
    setSelectedGuard(guard);
    setIsDetailOpen(true);
  };

  return (
    <>
      <Navbar title="Assigned Security Officers" />
      <div className="content-body">
        <div style={{ marginBottom: '20px' }}>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700 }}>Guard Personnel Roster</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
            Security officers deployed to protect your contracted facilities.
          </p>
        </div>

        {error && <div className="alert alert-danger">{error}</div>}

        <div className="card">
          {loading ? (
            <LoadingSpinner message="Loading assigned guards..." />
          ) : guards.length === 0 ? (
            <EmptyState title="No guards currently assigned" message="Guards will appear here when scheduled by the agency." />
          ) : (
            <div className="table-responsive">
              <table className="table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Officer Name</th>
                    <th>Designated Site</th>
                    <th>Duty Status</th>
                    <th style={{ textAlign: 'right' }}>Profile</th>
                  </tr>
                </thead>
                <tbody>
                  {guards.map((guard) => {
                    const fullName = guard.full_name || `${guard.user?.first_name || guard.first_name || ''} ${guard.user?.last_name || guard.last_name || ''}`.trim() || guard.username || 'Officer';
                    const siteName = guard.site_name || guard.site?.site_name || guard.site?.name || 'Multiple / Rotational';

                    return (
                      <tr key={guard.id}>
                        <td><strong>#{guard.id}</strong></td>
                        <td>{fullName}</td>
                        <td>{siteName}</td>
                        <td>
                          <StatusBadge status={guard.is_active !== false ? 'ACTIVE' : 'INACTIVE'} />
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          <button
                            className="btn btn-secondary btn-sm"
                            onClick={() => openDetails(guard)}
                          >
                            View Details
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

      {selectedGuard && (
        <Modal
          isOpen={isDetailOpen}
          title={`Guard Profile: ${selectedGuard.full_name || `#${selectedGuard.id}`}`}
          onClose={() => setIsDetailOpen(false)}
        >
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', fontSize: '0.9rem' }}>
            <div>
              <span style={{ color: 'var(--text-muted)' }}>Officer Name:</span>
              <p style={{ fontWeight: 600 }}>
                {selectedGuard.full_name || `${selectedGuard.user?.first_name || selectedGuard.first_name || ''} ${selectedGuard.user?.last_name || selectedGuard.last_name || ''}`.trim() || '-'}
              </p>
            </div>
            <div>
              <span style={{ color: 'var(--text-muted)' }}>Phone Number:</span>
              <p style={{ fontWeight: 600 }}>{selectedGuard.phone_number || '-'}</p>
            </div>
            <div>
              <span style={{ color: 'var(--text-muted)' }}>Assigned Site:</span>
              <p style={{ fontWeight: 600 }}>
                {selectedGuard.site_name || selectedGuard.site?.site_name || selectedGuard.site?.name || 'Assigned across company sites'}
              </p>
            </div>
            <div>
              <span style={{ color: 'var(--text-muted)' }}>Status:</span>
              <p><StatusBadge status={selectedGuard.is_active !== false ? 'ACTIVE' : 'INACTIVE'} /></p>
            </div>
          </div>
          <div className="modal-actions">
            <button className="btn btn-secondary" onClick={() => setIsDetailOpen(false)}>
              Close
            </button>
          </div>
        </Modal>
      )}
    </>
  );
};

export default AssignedGuards;
