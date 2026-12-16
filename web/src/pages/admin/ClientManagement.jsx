import React, { useState, useEffect } from 'react';
import Navbar from '../../components/Navbar';
import { LoadingSpinner, EmptyState, Modal } from '../../components/UIComponents';
import StatusBadge from '../../components/StatusBadge';
import { clientService } from '../../services/clientService';
import { extractApiError } from '../../utils/validators';
import { formatDateTime } from '../../utils/formatters';

const ClientManagement = () => {
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Modals
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedClient, setSelectedClient] = useState(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    company_name: '',
    contact_person: '',
    contact_phone: '',
    address: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const fetchClients = async () => {
    setLoading(true);
    try {
      const data = await clientService.getClients();
      setClients(Array.isArray(data) ? data : data.results || []);
    } catch (err) {
      setError(extractApiError(err, 'Failed to fetch clients'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchClients();
  }, []);

  const openCreateModal = () => {
    setSelectedClient(null);
    setFormData({
      username: '',
      email: '',
      password: '',
      company_name: '',
      contact_person: '',
      contact_phone: '',
      address: '',
    });
    setError('');
    setIsModalOpen(true);
  };

  const openEditModal = (client) => {
    setSelectedClient(client);
    setFormData({
      username: client.user?.username || client.username || '',
      email: client.user?.email || client.email || '',
      password: '',
      company_name: client.company_name || '',
      contact_person: client.contact_person || '',
      contact_phone: client.contact_phone || client.phone_number || '',
      address: client.address || '',
    });
    setError('');
    setIsModalOpen(true);
  };

  const openDetailModal = (client) => {
    setSelectedClient(client);
    setIsDetailOpen(true);
  };

  const handleDeactivate = async (client) => {
    const confirmText = `Are you sure you want to deactivate Client "${client.company_name}"? Sites and historical duty records will be preserved.`;
    if (!window.confirm(confirmText)) return;

    try {
      await clientService.deactivateClient(client.id);
      setSuccess(`Client "${client.company_name}" successfully deactivated.`);
      fetchClients();
    } catch (err) {
      setError(extractApiError(err, 'Failed to deactivate client'));
    }
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    setSuccess('');

    try {
      if (selectedClient) {
        const payload = { ...formData };
        if (!payload.password) delete payload.password;
        await clientService.updateClient(selectedClient.id, payload);
        setSuccess('Client updated successfully.');
      } else {
        await clientService.createClient(formData);
        setSuccess('Client account created successfully.');
      }
      setIsModalOpen(false);
      fetchClients();
    } catch (err) {
      setError(extractApiError(err, 'Failed to save client'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Navbar title="Client Account Management" />
      <div className="content-body">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <div>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 700 }}>Client Accounts</h2>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
              Manage commercial client organizations, contracts, and company credentials.
            </p>
          </div>
          <button className="btn btn-primary" onClick={openCreateModal}>
            + Onboard New Client
          </button>
        </div>

        {error && <div className="alert alert-danger">{error}</div>}
        {success && <div className="alert alert-success">{success}</div>}

        <div className="card">
          {loading ? (
            <LoadingSpinner message="Loading client accounts..." />
          ) : clients.length === 0 ? (
            <EmptyState title="No clients onboarded" message="Click '+ Onboard New Client' to create the first client account." />
          ) : (
            <div className="table-responsive">
              <table className="table">
                <thead>
                  <tr>
                    <th>Company Name</th>
                    <th>Contact Person</th>
                    <th>Email</th>
                    <th>Phone</th>
                    <th>Status</th>
                    <th>Onboarded</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {clients.map((client) => {
                    const isActive = client.is_active !== false && client.user?.is_active !== false;
                    return (
                      <tr key={client.id}>
                        <td><strong>{client.company_name}</strong></td>
                        <td>{client.contact_person || '-'}</td>
                        <td>{client.user?.email || client.email}</td>
                        <td>{client.contact_phone || client.phone_number || '-'}</td>
                        <td>
                          <StatusBadge status={isActive ? 'ACTIVE' : 'INACTIVE'} />
                        </td>
                        <td>{formatDateTime(client.created_at)}</td>
                        <td style={{ textAlign: 'right' }}>
                          <button
                            className="btn btn-secondary btn-sm"
                            style={{ marginRight: '6px' }}
                            onClick={() => openDetailModal(client)}
                          >
                            Details
                          </button>
                          <button
                            className="btn btn-secondary btn-sm"
                            style={{ marginRight: '6px' }}
                            onClick={() => openEditModal(client)}
                          >
                            Edit
                          </button>
                          {isActive && (
                            <button
                              className="btn btn-danger btn-sm"
                              onClick={() => handleDeactivate(client)}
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
        title={selectedClient ? `Edit Client: ${selectedClient.company_name}` : 'Onboard New Client Account'}
        onClose={() => setIsModalOpen(false)}
      >
        <form onSubmit={handleFormSubmit}>
          <div className="form-group">
            <label className="form-label">Company / Organization Name *</label>
            <input
              type="text"
              className="form-control"
              value={formData.company_name}
              onChange={(e) => setFormData({ ...formData, company_name: e.target.value })}
              placeholder="e.g. Acme Corporation"
              required
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Contact Person *</label>
              <input
                type="text"
                className="form-control"
                value={formData.contact_person}
                onChange={(e) => setFormData({ ...formData, contact_person: e.target.value })}
                placeholder="John Doe"
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Contact Phone *</label>
              <input
                type="text"
                className="form-control"
                value={formData.contact_phone}
                onChange={(e) => setFormData({ ...formData, contact_phone: e.target.value })}
                placeholder="+1 555-0188"
                required
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Portal Username *</label>
              <input
                type="text"
                className="form-control"
                value={formData.username}
                onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                required
                disabled={!!selectedClient}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Portal Email *</label>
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
              {selectedClient ? 'New Password (leave blank to keep current)' : 'Initial Password *'}
            </label>
            <input
              type="password"
              className="form-control"
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              required={!selectedClient}
              placeholder={selectedClient ? '••••••••' : 'Minimum 8 characters'}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Headquarters / Billing Address</label>
            <textarea
              className="form-control"
              rows={2}
              value={formData.address}
              onChange={(e) => setFormData({ ...formData, address: e.target.value })}
              placeholder="123 Business Way, Suite 400"
            />
          </div>

          <div className="modal-actions">
            <button type="button" className="btn btn-secondary" onClick={() => setIsModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Saving...' : selectedClient ? 'Update Client' : 'Onboard Client'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Details Modal */}
      {selectedClient && (
        <Modal
          isOpen={isDetailOpen}
          title={`Client Organization: ${selectedClient.company_name}`}
          onClose={() => setIsDetailOpen(false)}
        >
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', fontSize: '0.9rem' }}>
            <div>
              <span style={{ color: 'var(--text-muted)' }}>Company Name:</span>
              <p style={{ fontWeight: 600 }}>{selectedClient.company_name}</p>
            </div>
            <div>
              <span style={{ color: 'var(--text-muted)' }}>Contact Person:</span>
              <p style={{ fontWeight: 600 }}>{selectedClient.contact_person || '-'}</p>
            </div>
            <div>
              <span style={{ color: 'var(--text-muted)' }}>Portal Username:</span>
              <p style={{ fontWeight: 600 }}>{selectedClient.user?.username || selectedClient.username}</p>
            </div>
            <div>
              <span style={{ color: 'var(--text-muted)' }}>Email:</span>
              <p style={{ fontWeight: 600 }}>{selectedClient.user?.email || selectedClient.email}</p>
            </div>
            <div>
              <span style={{ color: 'var(--text-muted)' }}>Phone:</span>
              <p style={{ fontWeight: 600 }}>{selectedClient.contact_phone || selectedClient.phone_number || '-'}</p>
            </div>
            <div>
              <span style={{ color: 'var(--text-muted)' }}>Status:</span>
              <p>
                <StatusBadge status={selectedClient.is_active !== false ? 'ACTIVE' : 'INACTIVE'} />
              </p>
            </div>
            <div style={{ gridColumn: '1 / -1' }}>
              <span style={{ color: 'var(--text-muted)' }}>Registered Address:</span>
              <p style={{ fontWeight: 600 }}>{selectedClient.address || '-'}</p>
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

export default ClientManagement;
