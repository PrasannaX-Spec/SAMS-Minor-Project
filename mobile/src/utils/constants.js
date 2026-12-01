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

// Default API Base URL (Android emulator: 10.0.2.2, Physical device: LAN IP, iOS simulator: localhost)
export const DEFAULT_API_BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL || 'http://10.0.2.2:8000/api/v1';
