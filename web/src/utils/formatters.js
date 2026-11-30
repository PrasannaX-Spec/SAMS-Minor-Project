/**
 * Date and Time formatters
 */
export const formatDate = (dateString) => {
  if (!dateString) return '-';
  const d = new Date(dateString);
  if (isNaN(d.getTime())) return dateString;
  return d.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

export const formatDateTime = (dateTimeString) => {
  if (!dateTimeString) return '-';
  const d = new Date(dateTimeString);
  if (isNaN(d.getTime())) return dateTimeString;
  return d.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const formatTime = (timeString) => {
  if (!timeString) return '-';
  if (typeof timeString === 'string' && timeString.length >= 5 && /^\d{2}:\d{2}/.test(timeString)) {
    return timeString.slice(0, 5);
  }
  const d = new Date(timeString);
  if (isNaN(d.getTime())) return timeString;
  return d.toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const formatDuration = (durationString) => {
  if (!durationString) return '-';
  // If it's Django interval string like "08:15:00" or object
  return durationString;
};

/**
 * Status badge color helper
 */
export const getStatusBadgeClass = (status) => {
  if (!status) return 'badge-secondary';
  const s = status.toUpperCase();
  switch (s) {
    case 'PRESENT':
    case 'RESOLVED':
    case 'COMPLETED':
      return 'badge-success';
    case 'LATE':
    case 'ACKNOWLEDGED':
    case 'RESPONDED':
      return 'badge-warning';
    case 'PENDING':
    case 'SUBMITTED':
      return 'badge-info';
    case 'CANCELLED':
    case 'ABSENT':
      return 'badge-danger';
    case 'SCHEDULED':
      return 'badge-primary';
    default:
      return 'badge-secondary';
  }
};
