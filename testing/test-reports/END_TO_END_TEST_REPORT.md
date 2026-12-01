# End-to-End Test Report — Security Agency Management System

**Test Engineer:** Harsha (Engine 4 — Functional, Integration & E2E Testing)  
**Branch:** `harsha-testing` (merged `origin/develop` at `9daa71c`)  
**Date:** 2026-12-01  
**Target Server:** Live Django 5.1.7 (`127.0.0.1:8015`) backed by PostgreSQL 18 (`security_agency_db`)

---

## 1. End-to-End Workflow Results

All 5 required end-to-end workflows were executed live over HTTP against Django + PostgreSQL 18 and **5/5 passed**:

### Workflow 1: Admin creates guard → Admin schedules duty → Guard views duty (`E2E-WF1`)
* **Steps Executed:**
  1. Admin logged in (`POST /api/v1/auth/login/` → `200 OK`).
  2. Admin created Client 1 & Site 1 (`POST /api/v1/clients/`, `POST /api/v1/sites/` → `201 Created`).
  3. Admin created Guard 1 (`POST /api/v1/guards/` → `201 Created`).
  4. Admin created Duty Schedule `sch1` for today (`POST /api/v1/schedules/` → `201 Created`).
  5. Guard 1 logged in and queried `GET /api/v1/schedules/?duty_date=<today>`.
* **Observed Result:** `200 OK`, `sch1` present in Guard 1's assigned duties (`found=True`).
* **Status:** **PASS**

### Workflow 2: Guard checks in → Attendance is generated → Guard checks out → Attendance is completed (`E2E-WF2`)
* **Steps Executed:**
  1. Guard 1 submitted `POST /api/v1/attendance/check-in/` with `schedule_id=sch1` and Site 1 coordinates (`12.971600, 77.594600`).
  2. Verified `201 Created` with server-assigned `check_in_time` and `status="PRESENT"`.
  3. Guard 1 submitted `POST /api/v1/attendance/check-out/` with `schedule_id=sch1` and Site 1 coordinates.
* **Observed Result:** `200 OK`, `check_out_time` populated and `working_duration` computed server-side (`00:00:01.286151`).
* **Status:** **PASS**

### Workflow 3: Guard submits Emergency Alert → Admin receives alert → Admin responds → Guard receives notification → Client views relevant alert information (`E2E-WF3`)
* **Steps Executed:**
  1. Guard 1 submitted `POST /api/v1/emergency-alerts/` (`201 Created`).
  2. Admin responded via `POST /api/v1/emergency-alerts/{id}/respond/` with `status="ACKNOWLEDGED"` (`200 OK`).
  3. Guard 1 queried `GET /api/v1/notifications/` and found `notification_type="EMERGENCY_ALERT"` for `related_object_id`.
  4. Client 1 queried `GET /api/v1/emergency-alerts/{id}/` (`200 OK` with Admin response); Client 2 queried the same ID (`404 Not Found`).
* **Observed Result:** `ea=201, resp=200, notif=True, c1=200, c2=404`.
* **Status:** **PASS**

### Workflow 4: Guard reports incident → Admin responds → Guard receives response → Client views incident (`E2E-WF4`)
* **Steps Executed:**
  1. Verified Incident submission without GPS is rejected (`400 Bad Request`) under active-duty GPS geofence enforcement.
  2. Guard 1 submitted `POST /api/v1/incidents/` with Site 1 GPS coordinates (`201 Created`).
  3. Admin responded via `POST /api/v1/incidents/{id}/respond/` with `status="RESPONDED"` (`200 OK`).
  4. Guard 1 verified persistent `INCIDENT` notification in `GET /api/v1/notifications/`.
  5. Client 1 viewed incident + response (`200 OK`); Client 2 blocked (`404 Not Found`).
* **Observed Result:** `nogps=400, inc=201, resp=200, notif=True, c1=200, c2=404`.
* **Status:** **PASS**

### Workflow 5: Guard submits request → Admin responds → Guard receives response → Client views request (`E2E-WF5`)
* **Steps Executed:**
  1. Verified Request submission without GPS is rejected (`400 Bad Request`) under active-duty GPS geofence enforcement.
  2. Guard 1 submitted `POST /api/v1/requests/` with Site 1 GPS coordinates (`201 Created`).
  3. Admin responded via `POST /api/v1/requests/{id}/respond/` with `status="RESOLVED"` (`200 OK`).
  4. Guard 1 verified persistent `REQUEST` notification in `GET /api/v1/notifications/`.
  5. Client 1 viewed request + response (`200 OK`); Client 2 blocked (`404 Not Found`).
* **Observed Result:** `nogps=400, req=201, resp=200, notif=True, c1=200, c2=404`.
* **Status:** **PASS**
