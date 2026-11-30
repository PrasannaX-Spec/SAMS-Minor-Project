import React, { useState, useEffect } from 'react';
import Navbar from '../../components/Navbar';
import { LoadingSpinner, EmptyState } from '../../components/UIComponents';
import StatusBadge from '../../components/StatusBadge';
import { scheduleService } from '../../services/scheduleService';
import { extractApiError } from '../../utils/validators';
import { formatDate, formatTime } from '../../utils/formatters';

const DutySchedules = () => {
  const [schedules, setSchedules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [dateFilter, setDateFilter] = useState('');

  const fetchSchedules = async () => {
    setLoading(true);
    try {
      const params = {};
      if (dateFilter) params.duty_date = dateFilter;
      const data = await scheduleService.getSchedules(params);
      setSchedules(Array.isArray(data) ? data : data.results || []);
    } catch (err) {
      setError(extractApiError(err, 'Failed to fetch site duty schedules'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSchedules();
  }, [dateFilter]);

  return (
    <>
      <Navbar title="Facility Security Roster" />
      <div className="content-body">
        <div style={{ marginBottom: '20px' }}>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700 }}>Site Duty Schedules</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
            Current and planned guard shifts assigned to your facilities.
          </p>
        </div>

        {error && <div className="alert alert-danger">{error}</div>}

        {/* Filter */}
        <div className="filter-bar">
          <div className="filter-item">
            <label className="form-label">Filter by Shift Date</label>
            <input
              type="date"
              className="form-control"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
            />
          </div>
          {dateFilter && (
            <div style={{ alignSelf: 'flex-end', marginBottom: '2px' }}>
              <button className="btn btn-secondary btn-sm" onClick={() => setDateFilter('')}>
                Clear
              </button>
            </div>
          )}
        </div>

        <div className="card">
          {loading ? (
            <LoadingSpinner message="Loading scheduled guard shifts..." />
          ) : schedules.length === 0 ? (
            <EmptyState title="No scheduled shifts" message="There are no guard shifts scheduled for your sites on this date." />
          ) : (
            <div className="table-responsive">
              <table className="table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Time Window</th>
                    <th>Site Location</th>
                    <th>Assigned Guard</th>
                    <th>Schedule Status</th>
                  </tr>
                </thead>
                <tbody>
                  {schedules.map((schedule) => {
                    const guardName =
                      schedule.guard_name ||
                      (schedule.guard?.user?.first_name
                        ? `${schedule.guard.user.first_name} ${schedule.guard.user.last_name || ''}`.trim()
                        : `Guard #${schedule.guard?.id || schedule.guard}`);
                    const siteName = schedule.site_name || schedule.site?.site_name || schedule.site?.name || `Site #${schedule.site?.id || schedule.site}`;

                    return (
                      <tr key={schedule.id}>
                        <td><strong>{formatDate(schedule.duty_date)}</strong></td>
                        <td>{formatTime(schedule.start_time || schedule.scheduled_start_time)} - {formatTime(schedule.end_time || schedule.scheduled_end_time)}</td>
                        <td>{siteName}</td>
                        <td>{guardName}</td>
                        <td>
                          <StatusBadge status={schedule.status} />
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
    </>
  );
};

export default DutySchedules;
