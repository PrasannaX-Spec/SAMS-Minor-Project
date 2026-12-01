# Functional Test Report — Security Agency Management System

**Test Engineer:** Harsha (Engine 4 — Functional, Integration & E2E Testing)  
**Branch:** `harsha-testing` (synced with `origin/develop` at `e1abfce`)  
**Date:** 2026-12-01  
**Environment:** Python 3.14.3, Django 5.1.7, DRF 3.15.2, PostgreSQL 18 (`127.0.0.1:5432`), Node v24.14.0 (`web/` React 18.2.0, `mobile/` Expo ~50.0.0)  
**Coordination Note:** Complements Karthik's 200 Postman API test cases without duplicating Postman collection requests.

---

## 1. Test Execution Summary

| Area | Automated / Live Checks Run | Passed | Failed | Notes |
|---|---:|---:|---:|---|
| Django Backend Test Suite (PostgreSQL `test_security_agency_db`) | 34 | 34 | 0 | Executed in `93.818s` across all 10 apps (`accounts`, `clients`, `guards`, `sites`, `scheduling`, `attendance`, `emergency`, `incidents`, `requests`, `notifications`) |
| Live Functional, Attendance & RBAC Checks (`127.0.0.1:8015`) | 17 | 17 | 0 | Verified against live PostgreSQL `security_agency_db` |
| React Web (`web/`) Production Build & UI Inspection | 1 build + UI audit | 1 | 0 (1 UI filter defect logged) | `npm.cmd run build` compiled cleanly (`main.85c1407f.js`, `main.ed814c61.css`); `DEF-001` logged in `BUG_REPORT.md` |
| React Native (`mobile/`) UI & Service Audit | Static code audit | — | — | Expo native runtime not executed in Windows CLI; verified service/screen logic statically |

---

## 2. Role-Based Functional Verification

### 2.1 Admin (Web Portal & Backend)
| Test ID | Feature | Expected Behaviour | Observed Result | Status |
|---|---|---|---|---|
| `ADM-001` | Admin Login | `POST /api/v1/auth/login/` returns JWT pair & `role="ADMIN"` | `200 OK`, `role="ADMIN"` | **PASS** |
| `ADM-002` | Client Management | Admin creates, lists, updates, deactivates/activates Clients | `201 Created` on create (`c1=201, c2=201`); `clients` suite passed | **PASS** |
| `ADM-003` | Site Management | Admin creates sites with `latitude`, `longitude`, `geofence_radius` | `201 Created` (`s1=201` 150m, `s2=201` 100m); bad coords rejected | **PASS** |
| `ADM-004` | Guard Creation & Listing | Admin creates Guards; listing returns active/inactive guards | `201 Created` (`g1=201, g2=201`); `GuardManagement.jsx` wired to `guardService` | **PASS** |
| `ADM-005` | Guard Update & Deactivation | Admin updates phone, deactivates & reactivates Guard preserving history | `PATCH=200`, `deactivate=200`, `activate=200` | **PASS** |
| `ADM-006` | Duty Scheduling & Cancellation | Admin creates non-overlapping duties & cancels future duties; blocks overlaps/attendance-linked edits | `sch1=201`, `schB=201`, `cancel=200`; `DutySchedulingTests` passed | **PASS** |
| `ADM-007` | Attendance Monitoring | Admin views all attendance read-only (`AttendanceView.jsx` has no create/edit/delete UI) | `GET /api/v1/attendance/` `200 OK`; **Defect `DEF-001`:** UI sends `?date=` instead of `?duty_date=` | **PASS (with `DEF-001`)** |
| `ADM-008` | Emergency Alert Monitoring & Response | Admin views unified Emergency Alerts and responds (`ACKNOWLEDGED` / `RESOLVED`) | `POST /api/v1/emergency-alerts/{id}/respond/` `200 OK` | **PASS** |
| `ADM-009` | Incident & Request Management | Admin views Incidents/Requests and responds (`RESPONDED` / `RESOLVED`) | `POST .../respond/` `200 OK` for both | **PASS** |

### 2.2 Client (Web Portal & Backend)
| Test ID | Feature | Expected Behaviour | Observed Result | Status |
|---|---|---|---|---|
| `CLI-001` | Client Login | Client authenticates via shared JWT system; `ClientLayout.jsx` enforces `isClient` | `200 OK`, `role="CLIENT"` | **PASS** |
| `CLI-002` | View Assigned Guards & Details | Client views only guards assigned to own sites without private fields (`AssignedGuards.jsx`) | `GuardManagementTests.test_client_sees_only_assigned_guards_without_private_fields` passed | **PASS** |
| `CLI-003` | View Assigned Schedules | Client views schedules for own sites (`DutySchedules.jsx` sends `duty_date`) | `DutySchedulingTests.test_schedule_query_routes_and_role_isolation` passed | **PASS** |
| `CLI-004` | View Emergency Alerts, Incidents, Requests & Admin Responses | Client views records & Admin responses for own sites only | `200 OK` for Client 1; `404 Not Found` for Client 2 on all 3 modules | **PASS** |
| `CLI-005` | Access Restrictions | Client blocked from attendance (`403`), other Client's data (`404`), and Admin mutations (`403`) | `att=403`, `site2=404`, `client_create_guard=403` | **PASS** |

### 2.3 Guard (Mobile App & Backend)
| Test ID | Feature | Expected Behaviour | Observed Result | Status |
|---|---|---|---|---|
| `GRD-001` | Guard Login & Assigned Duties | Guard logs in and views own assigned duties | `200 OK`, `found=True` for assigned schedule | **PASS** |
| `GRD-002` | Check-In / Check-Out & Attendance History | Guard checks in/out with GPS (`AttendanceScreen.js`) and views own attendance | `201 Created` check-in, `200 OK` check-out with duration | **PASS** |
| `GRD-003` | Submit Emergency Alert | Unified Emergency Alert feature (`EmergencyAlertScreen.js` — no separate Panic/SOS) | `201 Created` via `POST /api/v1/emergency-alerts/` | **PASS** |
| `GRD-004` | Submit Incident & Request | Guard submits Incident and Request and views Admin responses | `201 Created` on both; Admin response visible | **PASS** |
| `GRD-005` | Notifications | Persistent DB notifications created on Admin response; unread count & mark-all-read work | `unread_count` `3 -> 0` after `mark-all-read/` (`200 OK`) | **PASS** |

---

## 3. Attendance & GPS Functional Validation

| Test ID | Scenario | Expected | Observed | Status |
|---|---|---|---|---|
| `ATT-001` | Invalid GPS location (outside site geofence) | `400 Bad Request` | `HTTP 400` (`13.0827, 80.2707` rejected for Site 1 `12.9716, 77.5946`, 150m) | **PASS** |
| `ATT-002` | Check-in on cancelled duty | `400 Bad Request` | `HTTP 400` on cancelled `schB` | **PASS** |
| `ATT-003` | Valid GPS check-in within grace period | `201 Created`, `status="PRESENT"` | `HTTP 201, status=PRESENT` | **PASS** |
| `ATT-004` | Duplicate check-in for same duty | `400 Bad Request` | `HTTP 400` | **PASS** |
| `ATT-005` | Duplicate check-out for same duty | `400 Bad Request` | `HTTP 400` | **PASS** |
| `ATT-006` | Late check-in (>15 min configurable grace period) | `201 Created`, `status="LATE"` | `HTTP 201, status=LATE` | **PASS** |
| `ATT-007` | Attendance immutability (API `POST`/`PATCH`/`DELETE`) | `405 Method Not Allowed` (or `403` for Guard) | `post=405, patch=405, delA=405, delG=403` | **PASS** |
| `ATT-008` | Automatic `ABSENT` marking (`mark_absent_duties`) | Creates `ABSENT` record after grace period; idempotent | `ABSENT_STATUS: ABSENT`; idempotency verified in `AttendanceAndGPSTests` | **PASS** |

---

## 4. Role-Based Access Control (RBAC) Matrix Verification

| Test ID | Check | Observed Result | Status |
|---|---|---|---|
| `RBAC-001` | Client blocked from `/api/v1/attendance/` & another Client's `/api/v1/sites/{id}/` | `att=403`, `site2=404` | **PASS** |
| `RBAC-002` | Unauthenticated `/api/v1/guards/` & Client `POST /api/v1/guards/` | `unauth=401`, `client_create_guard=403` | **PASS** |
| `RBAC-003` | Guard queries `/api/v1/attendance/?guard={other_guard_id}` | `g1_only=True` (scoped strictly to own records) | **PASS** |
