import React, { useState, useEffect } from 'react';
import Navbar from '../../components/Navbar';
import { LoadingSpinner, EmptyState, Modal } from '../../components/UIComponents';
import StatusBadge from '../../components/StatusBadge';
import { guardService } from '../../services/guardService';
import { extractApiError } from '../../utils/validators';
import { formatDateTime } from '../../utils/formatters';

const GuardManagement = () => {
  const [guards, setGuards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Modals
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedGuard, setSelectedGuard] = useState(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    first_name: '',
    last_name: '',
    full_name: '',
    phone_number: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const fetchGuards = async () => {
    setLoading(true);
    try {
      const data = await guardService.getGuards();
      setGuards(Array.isArray(data) ? data : data.results || []);
    } catch (err) {
      setError(extractApiError(err, 'Failed to fetch guards'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGuards();
  }, []);

  const openCreateModal = () => {
    setSelectedGuard(null);
    setFormData({
      username: '',
      email: '',
      password: '',
      first_name: '',
      last_name: '',
      full_name: '',
      phone_number: '',
    });
    setError('');
    setIsModalOpen(true);
  };

  const openEditModal = (guard) => {
    setSelectedGuard(guard);
    setFormData({
      username: guard.user?.username || guard.username || '',
      email: guard.user?.email || guard.email || '',
      password: '', // optional on update
      first_name: guard.user?.first_name || guard.first_name || '',
      last_name: guard.user?.last_name || guard.last_name || '',
      full_name: guard.full_name || '',
      phone_number: guard.phone_number || '',
    });
    setError('');
    setIsModalOpen(true);
  };

  const openDetailModal = (guard) => {
    setSelectedGuard(guard);
    setIsDetailOpen(true);
  };

  const handleDeactivate = async (guard) => {
    const label = guard.full_name || guard.username || guard.id;
    const confirmText = `Are you sure you want to deactivate Guard "${label}"? All historical attendance and duty records will be preserved.`;
    if (!window.confirm(confirmText)) return;

    try {
      await guardService.deactivateGuard(guard.id);
      setSuccess(`Guard ${label} successfully deactivated.`);
      fetchGuards();
    } catch (err) {
      setError(extractApiError(err, 'Failed to deactivate guard'));
    }
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    setSuccess('');

    try {
      const computedFullName =
        formData.full_name.trim() || `${formData.first_name} ${formData.last_name}`.trim();
      if (selectedGuard) {
        // Update
        const payload = {
          email: formData.email,
          full_name: computedFullName,
          phone_number: formData.phone_number,
        };
        await guardService.updateGuard(selectedGuard.id, payload);
        setSuccess('Guard details updated successfully.');
      } else {
        // Create
        await guardService.createGuard({
          ...formData,
          full_name: computedFullName,
        });
        setSuccess('New guard registered successfully.');
      }
      setIsModalOpen(false);
      fetchGuards();
    } catch (err) {
      setError(extractApiError(err, 'Failed to save guard'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Navbar title="Guard Workforce Management" />
      <div className="content-body">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <div>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 700 }}>Security Guards</h2>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
              Manage registered security personnel, badge assignments, and credentials.
            </p>
          </div>
          <button className="btn btn-primary" onClick={openCreateModal}>
            + Add New Guard
          </button>
        </div>

        {error && <div className="alert alert-danger">{error}</div>}
        {success && <div className="alert alert-success">{success}</div>}

        <div className="card">
          {loading ? (
            <LoadingSpinner message="Fetching guard directory..." />
          ) : guards.length === 0 ? (
            <EmptyState title="No guards registered" message="Click '+ Add New Guard' to onboard security guards." />
          ) : (
            <div className="table-responsive">
              <table className="table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Full Name</th>
                    <th>Username</th>
                    <th>Phone</th>
                    <th>Status</th>
                    <th>Registered</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {guards.map((guard) => {
                    const isActive = guard.is_active !== false && guard.user_is_active !== false;
                    const fullName =
                      guard.full_name ||
                      `${guard.user?.first_name || guard.first_name || ''} ${guard.user?.last_name || guard.last_name || ''}`.trim() ||
                      '-';
                    return (
                      <tr key={guard.id}>
                        <td><strong>#{guard.id}</strong></td>
                        <td>{fullName}</td>
                        <td>{guard.user?.username || guard.username}</td>
                        <td>{guard.phone_number || '-'}</td>
                        <td>
                          <StatusBadge status={isActive ? 'ACTIVE' : 'INACTIVE'} />
                        </td>
                        <td>{formatDateTime(guard.created_at)}</td>
                        <td style={{ textAlign: 'right' }}>
                          <button
                            className="btn btn-secondary btn-sm"
                            style={{ marginRight: '6px' }}
                            onClick={() => openDetailModal(guard)}
                          >
                            Details
                          </button>
                          <button
                            className="btn btn-secondary btn-sm"
                            style={{ marginRight: '6px' }}
                            onClick={() => openEditModal(guard)}
                          >
                            Edit
                          </button>
                          {isActive && (
                            <button
                              className="btn btn-danger btn-sm"
                              onClick={() => handleDeactivate(guard)}
                            >
                              Deactivate
                            </button>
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

      {/* Add / Edit Modal */}
      <Modal
        isOpen={isModalOpen}
        title={selectedGuard ? `Edit Guard: ${selectedGuard.full_name || selectedGuard.id}` : 'Register New Security Guard'}
        onClose={() => setIsModalOpen(false)}
      >
        <form onSubmit={handleFormSubmit}>
          {!selectedGuard && (
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">First Name</label>
                <input
                  type="text"
                  className="form-control"
                  value={formData.first_name}
                  onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Last Name</label>
                <input
                  type="text"
                  className="form-control"
                  value={formData.last_name}
                  onChange={(e) => setFormData({ ...formData, last_name: e.target.value })}
                />
              </div>
            </div>
          )}

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Full Name *</label>
              <input
                type="text"
                className="form-control"
                value={formData.full_name}
                onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                placeholder="John Doe"
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Phone Number *</label>
              <input
                type="text"
                className="form-control"
                value={formData.phone_number}
                onChange={(e) => setFormData({ ...formData, phone_number: e.target.value })}
                placeholder="+1 555-0199"
                required
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Username *</label>
              <input
                type="text"
                className="form-control"
                value={formData.username}
                onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                required
                disabled={!!selectedGuard}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Email Address *</label>
              <input
                type="email"
                className="form-control"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">
              {selectedGuard ? 'New Password (leave blank to keep current)' : 'Account Password *'}
            </label>
            <input
              type="password"
              className="form-control"
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              required={!selectedGuard}
              placeholder={selectedGuard ? '••••••••' : 'Minimum 8 characters'}
            />
          </div>

          <div className="modal-actions">
            <button type="button" className="btn btn-secondary" onClick={() => setIsModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Saving...' : selectedGuard ? 'Update Guard' : 'Create Guard'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Details Modal */}
      {selectedGuard && (
        <Modal
          isOpen={isDetailOpen}
          title={`Guard Profile: ${selectedGuard.full_name || selectedGuard.id}`}
          onClose={() => setIsDetailOpen(false)}
        >
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', fontSize: '0.9rem' }}>
            <div>
              <span style={{ color: 'var(--text-muted)' }}>Full Name:</span>
              <p style={{ fontWeight: 600 }}>
                {selectedGuard.full_name ||
                  `${selectedGuard.user?.first_name || selectedGuard.first_name || ''} ${selectedGuard.user?.last_name || selectedGuard.last_name || ''}`.trim() ||
                  '-'}
              </p>
            </div>
            <div>
              <span style={{ color: 'var(--text-muted)' }}>Guard ID:</span>
              <p style={{ fontWeight: 600 }}>#{selectedGuard.id}</p>
            </div>
            <div>
              <span style={{ color: 'var(--text-muted)' }}>Username:</span>
              <p style={{ fontWeight: 600 }}>{selectedGuard.user?.username || selectedGuard.username}</p>
            </div>
            <div>
              <span style={{ color: 'var(--text-muted)' }}>Email:</span>
              <p style={{ fontWeight: 600 }}>{selectedGuard.user?.email || selectedGuard.email}</p>
            </div>
            <div>
              <span style={{ color: 'var(--text-muted)' }}>Contact Phone:</span>
              <p style={{ fontWeight: 600 }}>{selectedGuard.phone_number || '-'}</p>
            </div>
            <div>
              <span style={{ color: 'var(--text-muted)' }}>Status:</span>
              <p>
                <StatusBadge status={selectedGuard.is_active !== false ? 'ACTIVE' : 'INACTIVE'} />
              </p>
            </div>
            <div>
              <span style={{ color: 'var(--text-muted)' }}>Registered Date:</span>
              <p style={{ fontWeight: 600 }}>{formatDateTime(selectedGuard.created_at)}</p>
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

export default GuardManagement;
