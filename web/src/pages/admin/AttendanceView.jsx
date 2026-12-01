import React, { useState, useEffect } from 'react';
import { CheckCircle2, Lock } from 'lucide-react';
import Navbar from '../../components/Navbar';
import { LoadingSpinner, EmptyState, Modal } from '../../components/UIComponents';
import StatusBadge from '../../components/StatusBadge';
import { attendanceService } from '../../services/attendanceService';
import { guardService } from '../../services/guardService';
import { siteService } from '../../services/siteService';
import { extractApiError } from '../../utils/validators';
import { formatDateTime, formatDate, formatDuration } from '../../utils/formatters';

const AttendanceView = () => {
  const [attendanceList, setAttendanceList] = useState([]);
  const [guards, setGuards] = useState([]);
  const [sites, setSites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Filters
  const [dateFilter, setDateFilter] = useState('');
  const [guardFilter, setGuardFilter] = useState('');
  const [siteFilter, setSiteFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // Detail Modal for GPS and Audit Trail
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);

  const fetchFilters = async () => {
    try {
      const [guardsData, sitesData] = await Promise.all([
        guardService.getGuards(),
        siteService.getSites(),
      ]);
      setGuards(Array.isArray(guardsData) ? guardsData : guardsData.results || []);
      setSites(Array.isArray(sitesData) ? sitesData : sitesData.results || []);
    } catch (err) {
      console.error('Error fetching filters:', err);
    }
  };

  const fetchAttendance = async () => {
    setLoading(true);
    try {
      const params = {};
      if (dateFilter) params.date = dateFilter;
      if (guardFilter) params.guard = guardFilter;
      if (siteFilter) params.site = siteFilter;
      if (statusFilter) params.status = statusFilter;

      const data = await attendanceService.getAttendance(params);
      setAttendanceList(Array.isArray(data) ? data : data.results || []);
    } catch (err) {
      setError(extractApiError(err, 'Failed to fetch attendance records'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFilters();
  }, []);

  useEffect(() => {
    fetchAttendance();
  }, [dateFilter, guardFilter, siteFilter, statusFilter]);

  const openDetails = (record) => {
    setSelectedRecord(record);
    setIsDetailOpen(true);
  };

  return (
    <>
      <Navbar title="System-Controlled Attendance Registry" />
      <div className="content-body">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <div>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 700 }}>Guard Attendance Records</h2>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
              System-controlled immutable attendance logs. Timestamps, geofence validations, and status calculations are enforced server-side.
            </p>
          </div>
          <div style={{ background: '#f1f5f9', padding: '6px 12px', borderRadius: '6px', fontSize: '0.8rem', color: '#475569', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <Lock size={14} /> <strong>Read-Only Audit Trail:</strong> Manual edits & deletions disabled per security rules.
          </div>
        </div>

        {error && <div className="alert alert-danger">{error}</div>}

        {/* Filter Bar */}
        <div className="filter-bar">
          <div className="filter-item">
            <label className="form-label">Filter by Date</label>
            <input
              type="date"
              className="form-control"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
            />
          </div>
          <div className="filter-item">
            <label className="form-label">Filter by Guard</label>
            <select
              className="form-control"
              value={guardFilter}
              onChange={(e) => setGuardFilter(e.target.value)}
            >
              <option value="">All Guards</option>
              {guards.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.full_name || g.user?.username || `Guard #${g.id}`}
                </option>
              ))}
            </select>
          </div>
          <div className="filter-item">
            <label className="form-label">Filter by Site</label>
            <select
              className="form-control"
              value={siteFilter}
              onChange={(e) => setSiteFilter(e.target.value)}
            >
              <option value="">All Sites</option>
              {sites.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.site_name || s.name}
                </option>
              ))}
            </select>
          </div>
          <div className="filter-item">
            <label className="form-label">Status</label>
            <select
              className="form-control"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">All Statuses</option>
              <option value="PRESENT">PRESENT</option>
              <option value="LATE">LATE</option>
              <option value="ABSENT">ABSENT</option>
            </select>
          </div>
          {(dateFilter || guardFilter || siteFilter || statusFilter) && (
            <div style={{ alignSelf: 'flex-end', marginBottom: '2px' }}>
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  setDateFilter('');
                  setGuardFilter('');
                  setSiteFilter('');
                  setStatusFilter('');
                }}
              >
                Reset
              </button>
            </div>
          )}
        </div>

        <div className="card">
          {loading ? (
            <LoadingSpinner message="Querying attendance ledger..." />
          ) : attendanceList.length === 0 ? (
            <EmptyState title="No attendance logs found" message="No check-in or checkout activity matching current filters." />
          ) : (
            <div className="table-responsive">
              <table className="table">
                <thead>
                  <tr>
                    <th>Record ID</th>
                    <th>Guard</th>
                    <th>Site</th>
                    <th>Duty Date</th>
                    <th>Check-In Time</th>
                    <th>Check-Out Time</th>
                    <th>Duration</th>
                    <th>Status</th>
                    <th>GPS Verification</th>
                    <th style={{ textAlign: 'right' }}>Audit</th>
                  </tr>
                </thead>
                <tbody>
                  {attendanceList.map((att) => {
                    const guardName = att.guard_name || att.guard?.full_name || `Guard #${att.guard?.id || att.guard}`;
                    const siteName = att.site_name || att.schedule?.site?.site_name || att.schedule?.site?.name || `Site #${att.schedule?.site || '-'}`;
                    const dutyDate = att.schedule?.duty_date || att.date;

                    return (
                      <tr key={att.id}>
                        <td><strong>#{att.id}</strong></td>
                        <td>{guardName}</td>
                        <td>{siteName}</td>
                        <td>{formatDate(dutyDate)}</td>
                        <td>{att.check_in_time ? formatDateTime(att.check_in_time) : '-'}</td>
                        <td>{att.check_out_time ? formatDateTime(att.check_out_time) : <em style={{ color: 'var(--text-muted)' }}>On Duty</em>}</td>
                        <td>{formatDuration(att.working_duration)}</td>
                        <td>
                          <StatusBadge status={att.status} />
                        </td>
                        <td>
                          {att.check_in_latitude && att.check_in_longitude ? (
                            <span className="badge badge-success" title={`Check-in: ${att.check_in_latitude}, ${att.check_in_longitude}`}>
                              <CheckCircle2 size={12} /> GPS Verified
                            </span>
                          ) : (
                            <span className="badge badge-secondary">-</span>
                          )}
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          <button
                            className="btn btn-secondary btn-sm"
                            onClick={() => openDetails(att)}
                          >
                            Inspect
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

      {/* Attendance Detail / GPS Audit Modal */}
      {selectedRecord && (
        <Modal
          isOpen={isDetailOpen}
          title={`Attendance Audit: Record #${selectedRecord.id}`}
          onClose={() => setIsDetailOpen(false)}
        >
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', fontSize: '0.9rem' }}>
            <div>
              <span style={{ color: 'var(--text-muted)' }}>Guard:</span>
              <p style={{ fontWeight: 600 }}>
                {selectedRecord.guard_name || selectedRecord.guard?.full_name || `Guard #${selectedRecord.guard}`}
              </p>
            </div>
            <div>
              <span style={{ color: 'var(--text-muted)' }}>Site:</span>
              <p style={{ fontWeight: 600 }}>
                {selectedRecord.site_name || selectedRecord.schedule?.site?.site_name || selectedRecord.schedule?.site?.name || '-'}
              </p>
            </div>
            <div>
              <span style={{ color: 'var(--text-muted)' }}>Schedule ID:</span>
              <p style={{ fontWeight: 600 }}>
                #{selectedRecord.schedule?.id || selectedRecord.schedule || '-'}
              </p>
            </div>
            <div>
              <span style={{ color: 'var(--text-muted)' }}>Attendance Status:</span>
              <p><StatusBadge status={selectedRecord.status} /></p>
            </div>
            <div>
              <span style={{ color: 'var(--text-muted)' }}>Server Check-In Timestamp:</span>
              <p style={{ fontWeight: 600 }}>{formatDateTime(selectedRecord.check_in_time)}</p>
            </div>
            <div>
              <span style={{ color: 'var(--text-muted)' }}>Server Check-Out Timestamp:</span>
              <p style={{ fontWeight: 600 }}>
                {selectedRecord.check_out_time ? formatDateTime(selectedRecord.check_out_time) : 'Active / Pending Checkout'}
              </p>
            </div>
            <div>
              <span style={{ color: 'var(--text-muted)' }}>Check-In GPS Coordinates:</span>
              <p style={{ fontWeight: 600 }}>
                {selectedRecord.check_in_latitude && selectedRecord.check_in_longitude
                  ? `${selectedRecord.check_in_latitude}, ${selectedRecord.check_in_longitude}`
                  : 'N/A'}
              </p>
            </div>
            <div>
              <span style={{ color: 'var(--text-muted)' }}>Check-Out GPS Coordinates:</span>
              <p style={{ fontWeight: 600 }}>
                {selectedRecord.check_out_latitude && selectedRecord.check_out_longitude
                  ? `${selectedRecord.check_out_latitude}, ${selectedRecord.check_out_longitude}`
                  : 'N/A'}
              </p>
            </div>
            <div style={{ gridColumn: '1 / -1' }}>
              <span style={{ color: 'var(--text-muted)' }}>Working Duration:</span>
              <p style={{ fontWeight: 600, fontSize: '1rem', color: 'var(--primary)' }}>
                {formatDuration(selectedRecord.working_duration)}
              </p>
            </div>
          </div>
          <div className="modal-actions">
            <button className="btn btn-secondary" onClick={() => setIsDetailOpen(false)}>
              Close Audit
            </button>
          </div>
        </Modal>
      )}
    </>
  );
};

export default AttendanceView;
