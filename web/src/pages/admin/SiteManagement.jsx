import React, { useState, useEffect } from 'react';
import Navbar from '../../components/Navbar';
import { LoadingSpinner, EmptyState, Modal } from '../../components/UIComponents';
import StatusBadge from '../../components/StatusBadge';
import { siteService } from '../../services/siteService';
import { clientService } from '../../services/clientService';
import { extractApiError, isValidCoordinates } from '../../utils/validators';
import { formatDateTime } from '../../utils/formatters';

const SiteManagement = () => {
  const [sites, setSites] = useState([]);
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Modals
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedSite, setSelectedSite] = useState(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    client: '',
    site_name: '',
    address: '',
    latitude: '',
    longitude: '',
    geofence_radius: '100', // default in meters
  });
  const [submitting, setSubmitting] = useState(false);

  // Filter
  const [clientFilter, setClientFilter] = useState('');

  const fetchData = async () => {
    setLoading(true);
    try {
      const [sitesData, clientsData] = await Promise.all([
        siteService.getSites(clientFilter ? { client: clientFilter } : {}),
        clientService.getClients(),
      ]);
      setSites(Array.isArray(sitesData) ? sitesData : sitesData.results || []);
      setClients(Array.isArray(clientsData) ? clientsData : clientsData.results || []);
    } catch (err) {
      setError(extractApiError(err, 'Failed to fetch site data'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [clientFilter]);

  const openCreateModal = () => {
    setSelectedSite(null);
    setFormData({
      client: clients[0]?.id || '',
      site_name: '',
      address: '',
      latitude: '',
      longitude: '',
      geofence_radius: '100',
    });
    setError('');
    setIsModalOpen(true);
  };

  const openEditModal = (site) => {
    setSelectedSite(site);
    setFormData({
      client: site.client?.id || site.client || '',
      site_name: site.site_name || site.name || '',
      address: site.address || '',
      latitude: site.latitude || '',
      longitude: site.longitude || '',
      geofence_radius: site.geofence_radius || '100',
    });
    setError('');
    setIsModalOpen(true);
  };

  const openDetailModal = (site) => {
    setSelectedSite(site);
    setIsDetailOpen(true);
  };

  const handleDeactivate = async (site) => {
    const label = site.site_name || site.name;
    const confirmText = `Are you sure you want to deactivate Site "${label}"? Historical duty schedules and attendance logs will be preserved.`;
    if (!window.confirm(confirmText)) return;

    try {
      await siteService.deactivateSite(site.id);
      setSuccess(`Site "${label}" successfully deactivated.`);
      fetchData();
    } catch (err) {
      setError(extractApiError(err, 'Failed to deactivate site'));
    }
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!isValidCoordinates(formData.latitude, formData.longitude)) {
      setError('Please provide valid decimal coordinates (Latitude: -90 to 90, Longitude: -180 to 180).');
      return;
    }

    setSubmitting(true);
    try {
      if (selectedSite) {
        await siteService.updateSite(selectedSite.id, formData);
        setSuccess('Site updated successfully.');
      } else {
        await siteService.createSite(formData);
        setSuccess('New client site created successfully.');
      }
      setIsModalOpen(false);
      fetchData();
    } catch (err) {
      setError(extractApiError(err, 'Failed to save site'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Navbar title="Client Sites & Geofencing" />
      <div className="content-body">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <div>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 700 }}>Security Sites</h2>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
              Manage physical client locations, GPS coordinates, and authorized geofence radii.
            </p>
          </div>
          <button className="btn btn-primary" onClick={openCreateModal}>
            + Add New Site
          </button>
        </div>

        {error && <div className="alert alert-danger">{error}</div>}
        {success && <div className="alert alert-success">{success}</div>}

        {/* Filter bar */}
        <div className="filter-bar">
          <div className="filter-item">
            <label className="form-label">Filter by Client Account</label>
            <select
              className="form-control"
              value={clientFilter}
              onChange={(e) => setClientFilter(e.target.value)}
            >
              <option value="">All Clients</option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.company_name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="card">
          {loading ? (
            <LoadingSpinner message="Loading client sites..." />
          ) : sites.length === 0 ? (
            <EmptyState title="No sites found" message="Click '+ Add New Site' to configure client physical locations." />
          ) : (
            <div className="table-responsive">
              <table className="table">
                <thead>
                  <tr>
                    <th>Site Name</th>
                    <th>Associated Client</th>
                    <th>Address</th>
                    <th>GPS Coordinates</th>
                    <th>Geofence Radius</th>
                    <th>Status</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {sites.map((site) => {
                    const isActive = site.is_active !== false;
                    const clientName = site.client_name || site.client?.company_name || `Client #${site.client}`;
                    return (
                      <tr key={site.id}>
                        <td><strong>{site.site_name || site.name}</strong></td>
                        <td>{clientName}</td>
                        <td>{site.address || '-'}</td>
                        <td>
                          <code>{site.latitude}, {site.longitude}</code>
                        </td>
                        <td>
                          <span className="badge badge-info">{site.geofence_radius} meters</span>
                        </td>
                        <td>
                          <StatusBadge status={isActive ? 'ACTIVE' : 'INACTIVE'} />
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          <button
                            className="btn btn-secondary btn-sm"
                            style={{ marginRight: '6px' }}
                            onClick={() => openDetailModal(site)}
                          >
                            Details
                          </button>
                          <button
                            className="btn btn-secondary btn-sm"
                            style={{ marginRight: '6px' }}
                            onClick={() => openEditModal(site)}
                          >
                            Edit
                          </button>
                          {isActive && (
                            <button
                              className="btn btn-danger btn-sm"
                              onClick={() => handleDeactivate(site)}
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
        title={selectedSite ? `Edit Site: ${selectedSite.site_name || selectedSite.name}` : 'Register Client Site'}
        onClose={() => setIsModalOpen(false)}
      >
        <form onSubmit={handleFormSubmit}>
          <div className="form-group">
            <label className="form-label">Client Organization *</label>
            <select
              className="form-control"
              value={formData.client}
              onChange={(e) => setFormData({ ...formData, client: e.target.value })}
              required
            >
              <option value="">Select a Client</option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.company_name}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Site Name *</label>
            <input
              type="text"
              className="form-control"
              value={formData.site_name}
              onChange={(e) => setFormData({ ...formData, site_name: e.target.value })}
              placeholder="e.g. Headquarters - North Wing"
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Physical Address *</label>
            <input
              type="text"
              className="form-control"
              value={formData.address}
              onChange={(e) => setFormData({ ...formData, address: e.target.value })}
              placeholder="e.g. 450 Tech Avenue, Block B"
              required
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Latitude * (-90 to 90)</label>
              <input
                type="number"
                step="any"
                className="form-control"
                value={formData.latitude}
                onChange={(e) => setFormData({ ...formData, latitude: e.target.value })}
                placeholder="12.971598"
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Longitude * (-180 to 180)</label>
              <input
                type="number"
                step="any"
                className="form-control"
                value={formData.longitude}
                onChange={(e) => setFormData({ ...formData, longitude: e.target.value })}
                placeholder="77.594566"
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Geofence Radius (meters) *</label>
            <input
              type="number"
              min="10"
              max="10000"
              className="form-control"
              value={formData.geofence_radius}
              onChange={(e) => setFormData({ ...formData, geofence_radius: e.target.value })}
              required
            />
            <small style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>
              The guard mobile app will check GPS within this radius for valid check-in/out.
            </small>
          </div>

          <div className="modal-actions">
            <button type="button" className="btn btn-secondary" onClick={() => setIsModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Saving...' : selectedSite ? 'Update Site' : 'Create Site'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Details Modal */}
      {selectedSite && (
        <Modal
          isOpen={isDetailOpen}
          title={`Site Details: ${selectedSite.site_name || selectedSite.name}`}
          onClose={() => setIsDetailOpen(false)}
        >
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', fontSize: '0.9rem' }}>
            <div>
              <span style={{ color: 'var(--text-muted)' }}>Site Name:</span>
              <p style={{ fontWeight: 600 }}>{selectedSite.site_name || selectedSite.name}</p>
            </div>
            <div>
              <span style={{ color: 'var(--text-muted)' }}>Client:</span>
              <p style={{ fontWeight: 600 }}>
                {selectedSite.client_name || selectedSite.client?.company_name || selectedSite.client}
              </p>
            </div>
            <div style={{ gridColumn: '1 / -1' }}>
              <span style={{ color: 'var(--text-muted)' }}>Address:</span>
              <p style={{ fontWeight: 600 }}>{selectedSite.address || '-'}</p>
            </div>
            <div>
              <span style={{ color: 'var(--text-muted)' }}>GPS Center:</span>
              <p style={{ fontWeight: 600 }}><code>{selectedSite.latitude}, {selectedSite.longitude}</code></p>
            </div>
            <div>
              <span style={{ color: 'var(--text-muted)' }}>Configured Geofence:</span>
              <p style={{ fontWeight: 600 }}>{selectedSite.geofence_radius} meters</p>
            </div>
            <div>
              <span style={{ color: 'var(--text-muted)' }}>Status:</span>
              <p>
                <StatusBadge status={selectedSite.is_active !== false ? 'ACTIVE' : 'INACTIVE'} />
              </p>
            </div>
            <div>
              <span style={{ color: 'var(--text-muted)' }}>Registered:</span>
              <p style={{ fontWeight: 600 }}>{formatDateTime(selectedSite.created_at)}</p>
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

export default SiteManagement;
