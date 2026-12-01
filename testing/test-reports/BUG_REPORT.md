# Bug Report — Security Agency Management System

**Test Engineer:** Harsha (Engine 4 — Functional, Integration & E2E Testing)  
**Branch Tested:** `harsha-testing` (synced with `origin/develop` at `e1abfce`)  
**Date:** 2026-12-01  

*(Per Engine 4 rules, application source code was not modified; defects are documented below for the responsible owners.)*

---

## DEF-001: Admin Attendance Date Filter Sends `?date=` Instead of `?duty_date=`
* **Defect ID:** `DEF-001`
* **Module:** Web Frontend (`web/`) — Admin Attendance Monitoring (`web/src/pages/admin/AttendanceView.jsx`)
* **Responsible Developer:** Naaz (`naaz`, `web/`)
* **Severity:** Medium (functional filter silently returns unfiltered results)
* **Status:** Open
* **Description:** `AttendanceView.jsx` (line 45) sets `params.date = dateFilter` when the Admin selects a date filter. However, the backend `AttendanceFilter` (`backend/apps/attendance/filters.py`) defines `duty_date`, `date_from`, and `date_to` — not `date`. `django-filter` silently ignores unknown query parameters, so filtering by date in the Admin Web UI returns all attendance records instead of records for the selected date.
* **Steps to Reproduce:**
  1. Log in to the Admin React Web portal (`http://localhost:3000/admin/attendance`).
  2. Select any date (e.g., `1999-01-01` with no records) in the **Filter by Date** input.
  3. Observe the network request `GET /api/v1/attendance/?date=1999-01-01`.
* **Expected Result:** Only attendance records matching `duty_date = 1999-01-01` (`0` records) should be returned.
* **Actual Result:** Live API verification (`INT-BUG-ATT-FILTER`) confirmed `GET /api/v1/attendance/?date=1999-01-01` returned `count: 6` (all records), whereas `GET /api/v1/attendance/?duty_date=1999-01-01` returned `count: 0`.
* **Evidence:**
  * `web/src/pages/admin/AttendanceView.jsx:45`: `if (dateFilter) params.date = dateFilter;`
  * `backend/apps/attendance/filters.py:9,15`: `duty_date = django_filters.DateFilter(field_name='schedule__duty_date')`
  * Live HTTP check `INT-BUG-ATT-FILTER`: `date_count=6, duty_date_count=0`
* **Recommended Fix:** Change `params.date = dateFilter` to `params.duty_date = dateFilter` in `web/src/pages/admin/AttendanceView.jsx` (matching `DutyScheduling.jsx:60`).

---

## DEF-002: Unused Mobile Service Helper Calls Non-Existent `/attendance/active/` Endpoint
* **Defect ID:** `DEF-002`
* **Module:** Mobile Frontend (`mobile/`) — Attendance Service (`mobile/src/services/attendanceService.js`)
* **Responsible Developer:** Naaz (`naaz`, `mobile/`)
* **Severity:** Low (dead code; not currently invoked by any screen, but will `404` if called)
* **Status:** Open
* **Description:** `mobile/src/services/attendanceService.js` (lines 42–45) exports `getActiveAttendance()`, which calls `GET /api/v1/attendance/active/`. No `/attendance/active/` action exists in `backend/apps/attendance/views.py` or `docs/RJ_API_CONTRACT.md`.
* **Steps to Reproduce:**
  1. Inspect `mobile/src/services/attendanceService.js` lines 42–45.
  2. Call `attendanceService.getActiveAttendance()` against the backend.
* **Expected Result:** Either remove the unused helper or align it with `GET /api/v1/attendance/my-attendance/` (or `/api/v1/attendance/`).
* **Actual Result:** Calling `/api/v1/attendance/active/` returns `404 Not Found` (currently masked because `AttendanceScreen.js` calls `getMyHistory()` instead).
* **Evidence:**
  * `mobile/src/services/attendanceService.js:42-45`
  * `backend/apps/attendance/urls.py` & `docs/RJ_API_CONTRACT.md`

---

## Previously Resolved Integration Defect (Reference)
* **`BUG-001` (Resolved in Phase 5 on `develop`):** PostgreSQL `SELECT ... FOR UPDATE` on nullable outer joins fixed via `select_for_update(of=('self',))` in `apps/notifications/services.py` and `apps/attendance/services.py`. Verified passing in Phase 6 & Engine 4 live tests.
