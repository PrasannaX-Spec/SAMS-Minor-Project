# Operational Modules API Contract (RJ — Engine 2)

**Base Prefix:** `/api/v1/`  
**Authentication:** Bearer JWT (`Authorization: Bearer <access_token>`)  
**Envelope Format:** Matches `apps.core.responses` (`success`, `message`, `data`, `errors`) and `StandardResultsSetPagination` (`?page=1&page_size=20`, max `100`).

---

## 1. Attendance & GPS (`/api/v1/attendance/`)

> **Role Rules:**
> - `GUARD`: Check-in, check-out, view own attendance (`my-attendance/`, list/retrieve scoped to self).
> - `ADMIN`: Read-only view of all attendance records.
> - `CLIENT`: **403 Forbidden** (no attendance access approved).
> - **Immutability:** `POST /attendance/`, `PUT`, `PATCH`, and `DELETE` return `405 Method Not Allowed`.

| Method | Endpoint | Access | Request Body / Query Params | Response / Notes |
|---|---|---|---|---|
| `POST` | `/api/v1/attendance/check-in/` | `GUARD` | `{"schedule_id": int, "latitude": decimal, "longitude": decimal}` | `201 Created`. Server records timestamp, GPS, calculates `PRESENT` / `LATE`, returns `geofence_verification`. |
| `POST` | `/api/v1/attendance/check-out/` | `GUARD` | `{"latitude": decimal, "longitude": decimal, "schedule_id"?: int, "attendance_id"?: int}` | `200 OK`. Server records timestamp, GPS, computes `working_duration` & `working_duration_minutes`. |
| `GET` | `/api/v1/attendance/my-attendance/` | `GUARD` | Filters: `status`, `site`, `duty_date`, `date_from`, `date_to`, `search`, `ordering` | `200 OK` paginated list of Guard's own attendance records. |
| `GET` | `/api/v1/attendance/` | `ADMIN` (all), `GUARD` (own) | Filters: `guard`, `schedule`, `status`, `site`, `client`, `duty_date`, `date_from`, `date_to` | `200 OK` paginated list. `CLIENT` gets `403`. |
| `GET` | `/api/v1/attendance/{id}/` | `ADMIN` (any), `GUARD` (own) | — | `200 OK` single attendance record. `CLIENT` gets `403`. |

---

## 2. Emergency Alerts (`/api/v1/emergency-alerts/`)

> **Unified Feature:** Panic and SOS are merged into one Emergency Alert resource.
> **Statuses:** `PENDING` → `ACKNOWLEDGED` / `RESOLVED`.
> **Mounted Prefix:** Matches `backend/config/urls.py` (`api/v1/emergency-alerts/`).

| Method | Endpoint | Access | Request Body / Query Params | Response / Notes |
|---|---|---|---|---|
| `POST` | `/api/v1/emergency-alerts/` | `GUARD` | `{"site"?: int, "schedule"?: int, "description"?: str, "latitude"?: decimal, "longitude"?: decimal}` | `201 Created`. Auto-resolves site from schedule/today's duty if omitted. |
| `GET` | `/api/v1/emergency-alerts/` | `ADMIN` (all), `GUARD` (own), `CLIENT` (own sites) | Filters: `guard`, `site`, `client`, `schedule`, `status`, `date_from`, `date_to` | `200 OK` paginated list. |
| `GET` | `/api/v1/emergency-alerts/{id}/` | `ADMIN`, `GUARD` (own), `CLIENT` (own sites) | — | `200 OK`. Out-of-scope IDs return `404`. |
| `POST` | `/api/v1/emergency-alerts/{id}/respond/` | `ADMIN` | `{"admin_response": str, "status": "ACKNOWLEDGED" | "RESOLVED"}` | `200 OK`. Updates response/timestamp & creates persistent `Notification` for the Guard. |

---

## 3. Incidents (`/api/v1/incidents/`)

> **Statuses:** `SUBMITTED` → `RESPONDED` / `RESOLVED`.

| Method | Endpoint | Access | Request Body / Query Params | Response / Notes |
|---|---|---|---|---|
| `POST` | `/api/v1/incidents/` | `GUARD` | `{"title": str, "description": str, "site"?: int, "schedule"?: int}` | `201 Created`. |
| `GET` | `/api/v1/incidents/` | `ADMIN` (all), `GUARD` (own), `CLIENT` (own sites) | Filters: `guard`, `site`, `client`, `schedule`, `status`, `date_from`, `date_to` | `200 OK` paginated list. |
| `GET` | `/api/v1/incidents/{id}/` | `ADMIN`, `GUARD` (own), `CLIENT` (own sites) | — | `200 OK`. |
| `POST` | `/api/v1/incidents/{id}/respond/` | `ADMIN` | `{"admin_response": str, "status": "RESPONDED" | "RESOLVED"}` | `200 OK`. Updates status & creates persistent `Notification` for the Guard. |

---

## 4. Requests (`/api/v1/requests/`)

> **Statuses:** `SUBMITTED` → `RESPONDED` / `RESOLVED`.

| Method | Endpoint | Access | Request Body / Query Params | Response / Notes |
|---|---|---|---|---|
| `POST` | `/api/v1/requests/` | `GUARD` | `{"title": str, "description": str, "site"?: int, "schedule"?: int}` | `201 Created`. |
| `GET` | `/api/v1/requests/` | `ADMIN` (all), `GUARD` (own), `CLIENT` (own sites) | Filters: `guard`, `site`, `client`, `schedule`, `status`, `date_from`, `date_to` | `200 OK` paginated list. |
| `GET` | `/api/v1/requests/{id}/` | `ADMIN`, `GUARD` (own), `CLIENT` (own sites) | — | `200 OK`. |
| `POST` | `/api/v1/requests/{id}/respond/` | `ADMIN` | `{"admin_response": str, "status": "RESPONDED" | "RESOLVED"}` | `200 OK`. Updates status & creates persistent `Notification` for the Guard. |

---

## 5. Notifications (`/api/v1/notifications/`)

> **Role Rules:** All endpoints are strictly scoped to `recipient = request.user`. Manual `POST`/`DELETE` return `405`.

| Method | Endpoint | Access | Request Body / Query Params | Response / Notes |
|---|---|---|---|---|
| `GET` | `/api/v1/notifications/` | Authenticated (own only) | Filters: `is_read`, `notification_type`, `related_object_type`, `date_from`, `date_to` | `200 OK` paginated list ordered newest-first. |
| `GET` | `/api/v1/notifications/{id}/` | Authenticated (own only) | — | `200 OK`. |
| `PATCH` | `/api/v1/notifications/{id}/read/` | Authenticated (own only) | `{}` | `200 OK`. Sets `is_read = true`. |
| `POST` | `/api/v1/notifications/mark-all-read/` | Authenticated (own only) | `{}` | `200 OK`. Returns `{"marked_read_count": int}`. |
| `GET` | `/api/v1/notifications/unread-count/` | Authenticated (own only) | — | `200 OK`. Returns `{"unread_count": int}`. |
