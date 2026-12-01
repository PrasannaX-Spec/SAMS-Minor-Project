# Integration Test Report — Security Agency Management System

**Test Engineer:** Harsha (Engine 4 — Functional, Integration & E2E Testing)  
**Branch:** `harsha-testing` (synced with `origin/develop` at `e1abfce`)  
**Date:** 2026-12-01  

---

## 1. Integration Scope Verified

1. **React.js Web (`web/`) ↔ Django REST Framework (`backend/`):** Axios interceptor, JWT refresh, `{success, message, data}` envelope unwrapping, and endpoint/query alignment.
2. **React Native Mobile (`mobile/`) ↔ Django REST Framework (`backend/`):** Service layer (`attendanceService`, `emergencyService`, `dutyService`, `incidentService`, `requestService`, `notificationService`), JWT storage/refresh, and payload alignment.
3. **Django ORM ↔ PostgreSQL 18 (`127.0.0.1:5432`, `security_agency_db`):** Migrations, `select_for_update(of=('self',))`, and DB-level triggers (`trg_protect_attendance`, `trg_prevent_attendance_delete`).
4. **Cross-Module Backend Integration:** Auth/JWT ↔ Protected APIs, Duty Scheduling ↔ Attendance, Emergency Alerts/Incidents/Requests ↔ Persistent Notifications.

---

## 2. Integration Verification Results

| Integration Area | Verification Method | Result | Findings / Notes |
|---|---|---|---|
| **Live Django ↔ PostgreSQL Health & Schema** | `manage.py check`, `makemigrations --check --dry-run`, `migrate`, `GET /api/v1/health/` | **PASS** | Zero pending migrations; all 15 migration groups applied to PostgreSQL 18 (`security_agency_db`); health returned `200 OK` |
| **PostgreSQL Attendance Triggers (`INT-DB-TRIGGERS`)** | Direct SQL `UPDATE` and `DELETE` against `attendance_attendance` | **PASS** | Both `UPDATE` and `DELETE` raised PostgreSQL trigger exceptions (`TRIGGERS: True True`) |
| **Authentication ↔ Protected APIs** | Live JWT login (`ADMIN`, `CLIENT`, `GUARD`) + unauthenticated probe | **PASS** | Unauthenticated calls rejected with `401`; role permissions enforced across all 10 app prefixes |
| **Scheduling ↔ Attendance** | Check-in against active vs cancelled schedule + schedule lock after attendance | **PASS** | Cancelled schedule check-in rejected (`400`); `DutySchedulingTests` confirms schedule edit/cancel blocked once attendance exists |
| **Operational Modules ↔ Notifications** | Admin `/respond/` on Emergency Alert, Incident, Request | **PASS** | Atomically creates persistent `Notification` (`EMERGENCY_ALERT`, `INCIDENT`, `REQUEST`) for submitting Guard |
| **React Web (`web/`) ↔ Django APIs** | `npm.cmd run build` + service/page contract audit | **PASS (1 Defect)** | Production build compiled (`main.85c1407f.js`, `main.ed814c61.css`); `web/src/services/api.js` unwraps `{success, message, data}` cleanly. **Defect `DEF-001`:** `AttendanceView.jsx:45` sends `params.date` instead of `params.duty_date` (verified live: `?date=1999-01-01` returned `6` unfiltered records while `?duty_date=1999-01-01` returned `0`) |
| **React Native (`mobile/`) ↔ Django APIs** | Static service/screen audit (`mobile/src/services/*.js`, `mobile/src/screens/*.js`) | **PARTIAL (Runtime not run)** | `attendanceService.js` (`schedule_id`), `emergencyService.js` (`schedule`, `site`), `notificationService.js`, and `api.js` envelope unwrapping align with backend. **Defect `DEF-002`:** Unused helper `getActiveAttendance()` in `mobile/src/services/attendanceService.js:42-44` calls `/attendance/active/` which does not exist on backend. Expo runtime not executed on Windows CLI |
