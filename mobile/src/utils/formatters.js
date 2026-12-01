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
  if (typeof timeString === 'string' && timeString.length >= 5) {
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
  if (typeof durationString === 'string') {
    return durationString.split('.')[0];
  }
  return String(durationString);
};

export const getStatusColors = (status) => {
  if (!status) return { bg: '#f1f5f9', text: '#475569' };
  const s = status.toUpperCase();
  switch (s) {
    case 'PRESENT':
    case 'RESOLVED':
    case 'COMPLETED':
      return { bg: '#ecfdf5', text: '#065f46' };
    case 'LATE':
    case 'ACKNOWLEDGED':
    case 'RESPONDED':
      return { bg: '#fffbeb', text: '#92400e' };
    case 'PENDING':
    case 'SUBMITTED':
      return { bg: '#f0f9ff', text: '#075985' };
    case 'CANCELLED':
    case 'ABSENT':
      return { bg: '#fef2f2', text: '#991b1b' };
    case 'SCHEDULED':
      return { bg: '#eff6ff', text: '#1e40af' };
    default:
      return { bg: '#f1f5f9', text: '#475569' };
  }
};
