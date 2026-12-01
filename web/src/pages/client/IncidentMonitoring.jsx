import React, { useState, useEffect } from 'react';
import { RefreshCw } from 'lucide-react';
import Navbar from '../../components/Navbar';
import { LoadingSpinner, EmptyState } from '../../components/UIComponents';
import StatusBadge from '../../components/StatusBadge';
import { incidentService } from '../../services/incidentService';
import { extractApiError } from '../../utils/validators';
import { formatDateTime } from '../../utils/formatters';

const IncidentMonitoring = () => {
  const [incidents, setIncidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchIncidents = async () => {
    setLoading(true);
    try {
      const data = await incidentService.getIncidents();
      setIncidents(Array.isArray(data) ? data : data.results || []);
    } catch (err) {
      setError(extractApiError(err, 'Failed to fetch incident log'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchIncidents();
  }, []);

  return (
    <>
      <Navbar title="Facility Incident Monitoring" />
      <div className="content-body">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <div>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 700 }}>Security Incident Reports</h2>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
              Field incidents filed by officers at your sites, alongside verified agency resolutions.
            </p>
          </div>
          <button className="btn btn-secondary btn-sm" onClick={fetchIncidents} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <RefreshCw size={14} /> Refresh
          </button>
        </div>

        {error && <div className="alert alert-danger">{error}</div>}

        <div className="card">
          {loading ? (
            <LoadingSpinner message="Loading site incidents..." />
          ) : incidents.length === 0 ? (
            <EmptyState title="No incident reports" message="No incidents currently logged for your properties." />
          ) : (
            <div className="table-responsive">
              <table className="table">
                <thead>
                  <tr>
                    <th>Date / Time</th>
                    <th>Facility</th>
                    <th>Incident Title</th>
                    <th>Report Details</th>
                    <th>Status</th>
                    <th>Agency Resolution / Response</th>
                  </tr>
                </thead>
                <tbody>
                  {incidents.map((inc) => (
                    <tr key={inc.id}>
                      <td>{formatDateTime(inc.created_at)}</td>
                      <td><strong>{inc.site_name || inc.site?.name || '-'}</strong></td>
                      <td><strong>{inc.title}</strong></td>
                      <td style={{ maxWidth: '280px', color: 'var(--text-muted)' }}>{inc.description}</td>
                      <td>
                        <StatusBadge status={inc.status} />
                      </td>
                      <td style={{ maxWidth: '260px' }}>
                        {inc.admin_response ? (
                          <div style={{ background: '#ecfdf5', color: '#065f46', padding: '6px 10px', borderRadius: '4px', fontSize: '0.85rem' }}>
                            {inc.admin_response}
                          </div>
                        ) : (
                          <em style={{ color: 'var(--text-muted)' }}>Under agency review</em>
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

export default IncidentMonitoring;
