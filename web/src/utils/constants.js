// User Roles
export const USER_ROLES = {
  ADMIN: 'ADMIN',
  CLIENT: 'CLIENT',
  GUARD: 'GUARD',
};

// Duty Schedule Statuses
export const SCHEDULE_STATUS = {
  SCHEDULED: 'SCHEDULED',
  COMPLETED: 'COMPLETED',
  CANCELLED: 'CANCELLED',
};

// Attendance Statuses (Determined by Backend)
export const ATTENDANCE_STATUS = {
  PRESENT: 'PRESENT',
  LATE: 'LATE',
  ABSENT: 'ABSENT',
};

// Emergency Alert Statuses
export const EMERGENCY_STATUS = {
  PENDING: 'PENDING',
  ACKNOWLEDGED: 'ACKNOWLEDGED',
  RESOLVED: 'RESOLVED',
};

// Incident & Request Statuses
export const REPORT_STATUS = {
  SUBMITTED: 'SUBMITTED',
  RESPONDED: 'RESPONDED',
  RESOLVED: 'RESOLVED',
};

// Notification Types
export const NOTIFICATION_TYPE = {
  EMERGENCY_ALERT: 'EMERGENCY_ALERT',
  INCIDENT: 'INCIDENT',
  REQUEST: 'REQUEST',
  SCHEDULE: 'SCHEDULE',
  GENERAL: 'GENERAL',
};

// API Base URL (auto-matches current browser hostname for LAN/hotspot access)
const getWebApiBaseUrl = () => {
  if (process.env.REACT_APP_API_BASE_URL) return process.env.REACT_APP_API_BASE_URL;
  if (typeof window !== 'undefined' && window.location && window.location.hostname) {
    const host = window.location.hostname;
    if (!host.endsWith('.trycloudflare.com') && !host.endsWith('.loca.lt')) {
      return `http://${host}:8000/api/v1`;
    }
  }
  return 'http://localhost:8000/api/v1';
};

export const API_BASE_URL = getWebApiBaseUrl();
