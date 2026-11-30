# API Contract Mismatch Report (Phase 7)

## Overview
During Phase 7 (integration of Naaz's `web/` React application and `mobile/` React Native application with Khaleel & RJ's integrated Django REST Framework backend), several API endpoint, response envelope, and serializer field mismatches were identified and resolved.

All fixes were applied in the frontend (`web/src/` and `mobile/src/`) without altering the verified backend API contract.

---

## 1. Response Envelope Mismatch
- **Backend Behavior:** All DRF views return responses wrapped in `{ "success": bool, "message": str, "data": <payload> }`.
- **Frontend Expectation:** Web and mobile Axios services expected `response.data` to contain the payload directly (e.g., `access`, `refresh`, `user`, or resource arrays/paginated objects).
- **Resolution:** Added a response interceptor in both [`web/src/services/api.js`](file:///E:/Rakshat/web/src/services/api.js) and [`mobile/src/services/api.js`](file:///E:/Rakshat/mobile/src/services/api.js) to unwrap `response.data = response.data.data` when `'success' in response.data && 'data' in response.data`. Updated token refresh handlers and [`web/src/utils/validators.js`](file:///E:/Rakshat/web/src/utils/validators.js) (`extractApiError`) accordingly.

---

## 2. Endpoint Path & HTTP Method Mismatches

| Feature | Frontend Original Path/Method | Integrated Backend Path/Method | Files Updated |
|---|---|---|---|
| Login | `POST /accounts/login/` | `POST /auth/login/` | `web/src/services/authService.js`, `web/src/services/api.js`, `mobile/src/services/authService.js`, `mobile/src/services/api.js` |
| Token Refresh | `POST /accounts/token/refresh/` | `POST /auth/refresh/` | `web/src/services/api.js`, `mobile/src/services/api.js` |
| Current User Profile | `GET /accounts/profile/` | `GET /auth/me/` | `web/src/services/authService.js`, `mobile/src/services/authService.js` |
| Logout | Client-side storage clear only | `POST /auth/logout/` + storage clear | `web/src/services/authService.js`, `mobile/src/services/authService.js` |
| Client Sites | `GET /clients/my-sites/` | `GET /sites/` (role-scoped by backend) | `web/src/services/clientService.js` |
| Client Guards | `GET /clients/my-guards/` | `GET /guards/` (role-scoped by backend) | `web/src/services/clientService.js` |
| Duty Schedules | `/scheduling/` | `/schedules/` | `web/src/services/scheduleService.js`, `mobile/src/services/dutyService.js` |
| Emergency Alerts | `/emergency/` | `/emergency-alerts/` | `web/src/services/emergencyService.js`, `mobile/src/services/emergencyService.js` |
| Mark Notification Read | `POST /notifications/{id}/read/` | `PATCH /notifications/{id}/read/` | `web/src/services/notificationService.js`, `mobile/src/services/notificationService.js` |

---

## 3. Model & Serializer Field Mismatches

| Entity | Frontend Original Field | Backend Serializer Field | Resolution |
|---|---|---|---|
| **Guard** | `badge_number`, `assigned_site_name` | `full_name`, `phone_number`, `guard_name` | Replaced `badge_number` displays/filters with `full_name` / `guard_name` / `#id` across web admin/client pages and mobile screens (`GuardManagement.jsx`, `AttendanceView.jsx`, `EmergencyAlerts.jsx`, `IncidentManagement.jsx`, `RequestManagement.jsx`, `AssignedGuards.jsx`, `DashboardScreen.js`, `ProfileScreen.js`). |
| **Site** | `name` | `site_name` | Updated `SiteManagement.jsx` form/payload and added `site_name` fallbacks across web & mobile views. |
| **DutySchedule** | `scheduled_start_time`, `scheduled_end_time` | `start_time`, `end_time` | Updated `DutyScheduling.jsx`, `DutySchedules.jsx`, `AttendanceScreen.js`, `DashboardScreen.js`, and `DutyManagementScreen.js` to use `start_time`/`end_time` (with fallback). |
| **Attendance Check-In/Out** | `duty_schedule` | `schedule_id` | Updated `mobile/src/services/attendanceService.js` to send `schedule_id` instead of `duty_schedule`. |
| **Attendance Filter** | `date` query param | `duty_date` query param | Updated `AdminDashboard.jsx` to pass `duty_date`. |
| **Time Formatting** | `HH:MM` (5 chars) regex | `HH:MM:SS` strings from Django `TimeField` | Updated `formatTime` in `web/src/utils/formatters.js` to handle `HH:MM:SS`. |
