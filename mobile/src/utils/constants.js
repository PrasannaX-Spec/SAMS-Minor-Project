export const USER_ROLES = {
  GUARD: 'GUARD',
};

export const SCHEDULE_STATUS = {
  SCHEDULED: 'SCHEDULED',
  COMPLETED: 'COMPLETED',
  CANCELLED: 'CANCELLED',
};

export const ATTENDANCE_STATUS = {
  PRESENT: 'PRESENT',
  LATE: 'LATE',
  ABSENT: 'ABSENT',
};

export const EMERGENCY_STATUS = {
  PENDING: 'PENDING',
  ACKNOWLEDGED: 'ACKNOWLEDGED',
  RESOLVED: 'RESOLVED',
};

export const REPORT_STATUS = {
  SUBMITTED: 'SUBMITTED',
  RESPONDED: 'RESPONDED',
  RESOLVED: 'RESOLVED',
};

// Default API Base URL: on web, match the current browser host automatically so any Wi-Fi/hotspot IP works instantly
const getDefaultApiBaseUrl = () => {
  if (typeof window !== 'undefined' && window.location && window.location.hostname) {
    const host = window.location.hostname;
    if (!host.endsWith('.trycloudflare.com') && !host.endsWith('.loca.lt')) {
      return `http://${host}:8000/api/v1`;
    }
  }
  return process.env.EXPO_PUBLIC_API_BASE_URL || 'http://10.0.2.2:8000/api/v1';
};

export const DEFAULT_API_BASE_URL = getDefaultApiBaseUrl();
