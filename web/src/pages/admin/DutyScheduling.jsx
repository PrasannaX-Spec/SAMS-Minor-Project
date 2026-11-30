import React, { useState, useEffect } from 'react';
import Navbar from '../../components/Navbar';
import { LoadingSpinner, EmptyState, Modal } from '../../components/UIComponents';
import StatusBadge from '../../components/StatusBadge';
import { scheduleService } from '../../services/scheduleService';
import { guardService } from '../../services/guardService';
import { clientService } from '../../services/clientService';
import { siteService } from '../../services/siteService';
import { extractApiError, isValidTimeRange } from '../../utils/validators';
import { formatDate, formatTime } from '../../utils/formatters';

const DutyScheduling = () => {
  const [schedules, setSchedules] = useState([]);
  const [guards, setGuards] = useState([]);
  const [clients, setClients] = useState([]);
  const [sites, setSites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Modals
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedSchedule, setSelectedSchedule] = useState(null);

  // Form State
  const [formData, setFormData] = useState({
    guard: '',
    client: '',
    site: '',
    duty_date: '',
    scheduled_start_time: '08:00',
    scheduled_end_time: '16:00',
  });
  const [submitting, setSubmitting] = useState(false);

  // Filters
  const [dateFilter, setDateFilter] = useState('');
  const [guardFilter, setGuardFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const fetchDependencies = async () => {
    try {
      const [guardsData, clientsData, sitesData] = await Promise.all([
        guardService.getGuards({ is_active: true }),
        clientService.getClients({ is_active: true }),
        siteService.getSites({ is_active: true }),
      ]);
      setGuards(Array.isArray(guardsData) ? guardsData : guardsData.results || []);
      setClients(Array.isArray(clientsData) ? clientsData : clientsData.results || []);
      setSites(Array.isArray(sitesData) ? sitesData : sitesData.results || []);
    } catch (err) {
      console.error('Error fetching dependencies:', err);
    }
  };

  const fetchSchedules = async () => {
    setLoading(true);
    try {
      const params = {};
      if (dateFilter) params.duty_date = dateFilter;
      if (guardFilter) params.guard = guardFilter;
      if (statusFilter) params.status = statusFilter;

      const data = await scheduleService.getSchedules(params);
      setSchedules(Array.isArray(data) ? data : data.results || []);
    } catch (err) {
      setError(extractApiError(err, 'Failed to fetch duty schedules'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDependencies();
  }, []);

  useEffect(() => {
    fetchSchedules();
  }, [dateFilter, guardFilter, statusFilter]);

  // Filter sites when client selection changes in modal
  const filteredSitesForClient = formData.client
    ? sites.filter((s) => String(s.client?.id || s.client) === String(formData.client))
    : sites;

  const openCreateModal = () => {
    setSelectedSchedule(null);
    const today = new Date().toISOString().split('T')[0];
    const firstClient = clients[0]?.id || '';
    const availableSites = firstClient
      ? sites.filter((s) => String(s.client?.id || s.client) === String(firstClient))
      : sites;

    setFormData({
      guard: guards[0]?.id || '',
      client: firstClient,
      site: availableSites[0]?.id || '',
      duty_date: today,
      scheduled_start_time: '08:00',
      scheduled_end_time: '16:00',
    });
    setError('');
    setIsModalOpen(true);
  };

  const openEditModal = (schedule) => {
    setSelectedSchedule(schedule);
    setFormData({
      guard: schedule.guard?.id || schedule.guard || '',
      client: schedule.client?.id || schedule.client || '',
      site: schedule.site?.id || schedule.site || '',
      duty_date: schedule.duty_date || '',
      scheduled_start_time: schedule.scheduled_start_time?.slice(0, 5) || '08:00',
      scheduled_end_time: schedule.scheduled_end_time?.slice(0, 5) || '16:00',
    });
    setError('');
    setIsModalOpen(true);
  };

  const handleCancelSchedule = async (schedule) => {
    if (schedule.status === 'CANCELLED') return;
    const confirmCancel = window.confirm(
      `Cancel duty schedule #${schedule.id} for ${formatDate(schedule.duty_date)}? Cancelled duties cannot be checked in.`
    );
    if (!confirmCancel) return;

    try {
      await scheduleService.cancelSchedule(schedule.id);
      setSuccess(`Schedule #${schedule.id} marked as CANCELLED.`);
      fetchSchedules();
    } catch (err) {
      setError(extractApiError(err, 'Failed to cancel schedule'));
    }
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!isValidTimeRange(formData.scheduled_start_time, formData.scheduled_end_time)) {
      setError('Invalid duty duration: Scheduled end time must be after scheduled start time.');
      return;
    }

    setSubmitting(true);
    try {
      if (selectedSchedule) {
        await scheduleService.updateSchedule(selectedSchedule.id, formData);
        setSuccess('Duty schedule updated successfully.');
      } else {
        await scheduleService.createSchedule(formData);
        setSuccess('Duty scheduled successfully.');
      }
      setIsModalOpen(false);
      fetchSchedules();
    } catch (err) {
      setError(extractApiError(err, 'Failed to save duty schedule. Check for guard overlaps or inactive guards.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Navbar title="Guard Duty Roster & Scheduling" />
      <div className="content-body">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <div>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 700 }}>Duty Schedules</h2>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
              Assign certified guards to client sites with strict overlap prevention.
            </p>
          </div>
          <button className="btn btn-primary" onClick={openCreateModal}>
            + Schedule Duty
          </button>
        </div>

        {error && <div className="alert alert-danger">{error}</div>}
        {success && <div className="alert alert-success">{success}</div>}

        {/* Filters */}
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
                  {g.badge_number} - {g.user?.first_name} {g.user?.last_name}
                </option>
              ))}
            </select>
          </div>
          <div className="filter-item">
            <label className="form-label">Filter by Status</label>
            <select
              className="form-control"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">All Statuses</option>
              <option value="SCHEDULED">SCHEDULED</option>
              <option value="COMPLETED">COMPLETED</option>
              <option value="CANCELLED">CANCELLED</option>
            </select>
          </div>
          {(dateFilter || guardFilter || statusFilter) && (
            <div style={{ alignSelf: 'flex-end', marginBottom: '2px' }}>
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  setDateFilter('');
                  setGuardFilter('');
                  setStatusFilter('');
                }}
              >
                Clear Filters
              </button>
            </div>
          )}
        </div>

        <div className="card">
          {loading ? (
            <LoadingSpinner message="Loading duty roster..." />
          ) : schedules.length === 0 ? (
            <EmptyState title="No schedules found" message="Click '+ Schedule Duty' to assign a guard to a site." />
          ) : (
            <div className="table-responsive">
              <table className="table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Date</th>
                    <th>Time Window</th>
                    <th>Guard</th>
                    <th>Client</th>
                    <th>Site</th>
                    <th>Status</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {schedules.map((schedule) => {
                    const guardName = schedule.guard_name || schedule.guard?.user?.first_name 
                      ? `${schedule.guard.user.first_name} ${schedule.guard.user.last_name || ''} (${schedule.guard.badge_number})`
                      : `Guard #${schedule.guard?.id || schedule.guard}`;
                    const clientName = schedule.client_name || schedule.client?.company_name || `Client #${schedule.client?.id || schedule.client}`;
                    const siteName = schedule.site_name || schedule.site?.name || `Site #${schedule.site?.id || schedule.site}`;
                    const isCancelled = schedule.status === 'CANCELLED';

                    return (
                      <tr key={schedule.id}>
                        <td><strong>#{schedule.id}</strong></td>
                        <td>{formatDate(schedule.duty_date)}</td>
                        <td>
                          {formatTime(schedule.scheduled_start_time)} - {formatTime(schedule.scheduled_end_time)}
                        </td>
                        <td>{guardName}</td>
                        <td>{clientName}</td>
                        <td>{siteName}</td>
                        <td>
                          <StatusBadge status={schedule.status} />
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          {!isCancelled && schedule.status !== 'COMPLETED' && (
                            <>
                              <button
                                className="btn btn-secondary btn-sm"
                                style={{ marginRight: '6px' }}
                                onClick={() => openEditModal(schedule)}
                              >
                                Edit
                              </button>
                              <button
                                className="btn btn-danger btn-sm"
                                onClick={() => handleCancelSchedule(schedule)}
                              >
                                Cancel
                              </button>
                            </>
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

      {/* Schedule Modal */}
      <Modal
        isOpen={isModalOpen}
        title={selectedSchedule ? `Edit Schedule #${selectedSchedule.id}` : 'Assign Guard Duty'}
        onClose={() => setIsModalOpen(false)}
      >
        <form onSubmit={handleFormSubmit}>
          <div className="form-group">
            <label className="form-label">Assign Guard *</label>
            <select
              className="form-control"
              value={formData.guard}
              onChange={(e) => setFormData({ ...formData, guard: e.target.value })}
              required
            >
              <option value="">Select an Active Guard</option>
              {guards.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.badge_number} — {g.user?.first_name} {g.user?.last_name} ({g.user?.username})
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Client Organization *</label>
            <select
              className="form-control"
              value={formData.client}
              onChange={(e) => {
                const newClient = e.target.value;
                const newAvailable = sites.filter((s) => String(s.client?.id || s.client) === String(newClient));
                setFormData({
                  ...formData,
                  client: newClient,
                  site: newAvailable[0]?.id || '',
                });
              }}
              required
            >
              <option value="">Select Client</option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.company_name}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Assigned Site *</label>
            <select
              className="form-control"
              value={formData.site}
              onChange={(e) => setFormData({ ...formData, site: e.target.value })}
              required
            >
              <option value="">Select a Site</option>
              {filteredSitesForClient.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.address})
                </option>
              ))}
            </select>
            <small style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>
              Only sites belonging to the selected client are displayed.
            </small>
          </div>

          <div className="form-group">
            <label className="form-label">Duty Date *</label>
            <input
              type="date"
              className="form-control"
              value={formData.duty_date}
              onChange={(e) => setFormData({ ...formData, duty_date: e.target.value })}
              required
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Scheduled Start Time *</label>
              <input
                type="time"
                className="form-control"
                value={formData.scheduled_start_time}
                onChange={(e) => setFormData({ ...formData, scheduled_start_time: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Scheduled End Time *</label>
              <input
                type="time"
                className="form-control"
                value={formData.scheduled_end_time}
                onChange={(e) => setFormData({ ...formData, scheduled_end_time: e.target.value })}
                required
              />
            </div>
          </div>

          <div className="modal-actions">
            <button type="button" className="btn btn-secondary" onClick={() => setIsModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Saving...' : selectedSchedule ? 'Update Duty' : 'Confirm Schedule'}
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
};

export default DutyScheduling;
