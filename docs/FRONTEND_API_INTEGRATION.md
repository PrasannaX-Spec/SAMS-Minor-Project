# SGIMS Frontend API Integration Documentation

**Author:** Naaz (Engine 3 – Interface & Access)  
**System:** Security Agency Management System  
**Base API Prefix:** `/api/v1/`  
**Communication Standard:** RESTful JSON via Axios

---

## 1. Authentication & JWT Token Lifecycle

Both the React.js web portal and the React Native mobile application use a single shared JWT authentication mechanism provided by Simple JWT on the Django backend.

### Login Request
- **Endpoint:** `POST /api/v1/accounts/login/`
- **Request Body:**
  ```json
  {
    "username": "guard01",
    "password": "SecurePassword123"
  }
  ```
- **Response (200 OK):**
  ```json
  {
    "access": "<JWT_ACCESS_TOKEN>",
    "refresh": "<JWT_REFRESH_TOKEN>",
    "user": {
      "id": 12,
      "username": "guard01",
      "email": "guard01@agency.com",
      "role": "GUARD",
      "first_name": "John",
      "last_name": "Smith",
      "badge_number": "SEC-1001"
    }
  }
  ```

### Automatic Token Refresh
- **Endpoint:** `POST /api/v1/accounts/token/refresh/`
- **Request Body:**
  ```json
  {
    "refresh": "<JWT_REFRESH_TOKEN>"
  }
  ```
- **Response (200 OK):**
  ```json
  {
    "access": "<NEW_JWT_ACCESS_TOKEN>"
  }
  ```
*Both `web/src/services/api.js` and `mobile/src/services/api.js` feature Axios response interceptors that automatically catch 401 Unauthorized errors, pause concurrent requests in a queue, request a fresh access token using the refresh token, update headers, and replay failed requests seamlessly without logging out the user.*

---

## 2. API Endpoint Matrix by Role

| Resource | HTTP Method | Endpoint | Admin (Web) | Client (Web) | Guard (Mobile) |
|---|---|---|:---:|:---:|:---:|
| **Authentication** | POST | `/accounts/login/` | Yes | Yes | Yes |
| **Token Refresh** | POST | `/accounts/token/refresh/` | Yes | Yes | Yes |
| **Profile** | GET | `/accounts/profile/` | Yes | Yes | Yes |
| **Guards** | GET | `/guards/` | List all | Scoped to site | Read self |
| **Guards** | POST | `/guards/` | Create guard | Denied | Denied |
| **Guards** | PATCH | `/guards/{id}/` | Update guard | Denied | Denied |
| **Guards** | POST | `/guards/{id}/deactivate/` | Soft delete | Denied | Denied |
| **Clients** | GET | `/clients/` | List all | Scoped to self | Denied |
| **Clients** | POST | `/clients/` | Onboard | Denied | Denied |
| **Clients** | PATCH | `/clients/{id}/` | Update | Denied | Denied |
| **Sites** | GET | `/sites/` | List all | Scoped to self | Denied |
| **Sites** | POST | `/sites/` | Create site | Denied | Denied |
| **Sites** | PATCH | `/sites/{id}/` | Update site | Denied | Denied |
| **Duty Scheduling** | GET | `/scheduling/` | Filter all | Scoped to site | Assigned only |
| **Duty Scheduling** | POST | `/scheduling/` | Create roster | Denied | Denied |
| **Duty Scheduling** | PATCH | `/scheduling/{id}/` | Update | Denied | Denied |
| **Duty Scheduling** | POST | `/scheduling/{id}/cancel/` | Cancel | Denied | Denied |
| **Attendance Audit** | GET | `/attendance/` | Read-only audit | Excluded | Read self |
| **Check-In** | POST | `/attendance/check-in/` | Denied | Denied | Verified GPS |
| **Check-Out** | POST | `/attendance/check-out/` | Denied | Denied | Verified GPS |
| **Emergency Alerts** | GET | `/emergency/` | All alerts | Scoped to site | Submitted by self |
| **Emergency Alerts** | POST | `/emergency/` | Denied | Denied | Single trigger |
| **Emergency Alerts** | POST | `/emergency/{id}/respond/` | Respond & Status | Denied | Denied |
| **Incidents** | GET | `/incidents/` | View all | Scoped to site | Submitted by self |
| **Incidents** | POST | `/incidents/` | Denied | Denied | Submit report |
| **Incidents** | POST | `/incidents/{id}/respond/` | Respond & Status | Denied | Denied |
| **Requests** | GET | `/requests/` | View all | Scoped to site | Submitted by self |
| **Requests** | POST | `/requests/` | Denied | Denied | Submit request |
| **Requests** | POST | `/requests/{id}/respond/` | Respond & Status | Denied | Denied |
| **Notifications** | GET | `/notifications/` | View | View | View |
| **Notifications** | POST | `/notifications/{id}/read/` | Read | Read | Read |

---

## 3. Authoritative Attendance & GPS Geofencing Contract

### Check-In (`POST /api/v1/attendance/check-in/`)
- Guard submits device GPS coordinates and duty schedule ID.
- The backend verifies:
  1. The duty exists, is assigned to this guard, and is not cancelled.
  2. The current server time is within the scheduled shift window (including grace period).
  3. The guard is within `site.geofence_radius` meters of `site.latitude, site.longitude`.
  4. No existing active attendance record exists for this schedule.
- Backend calculates `PRESENT` vs `LATE` based on server timestamp and grace period.
- **Request:**
  ```json
  {
    "duty_schedule": 104,
    "latitude": 12.971598,
    "longitude": 77.594566
  }
  ```
- **Response (201 Created):**
  ```json
  {
    "id": 501,
    "schedule": 104,
    "guard": 12,
    "guard_name": "John Smith (SEC-1001)",
    "site_name": "Acme North Campus",
    "check_in_time": "2026-11-30T08:05:00Z",
    "check_out_time": null,
    "check_in_latitude": "12.971598",
    "check_in_longitude": "77.594566",
    "status": "PRESENT",
    "working_duration": null
  }
  ```

### Check-Out (`POST /api/v1/attendance/check-out/`)
- Guard submits checkout GPS coordinates.
- Backend computes duration and marks record complete.
- **Request:**
  ```json
  {
    "duty_schedule": 104,
    "attendance_id": 501,
    "latitude": 12.971602,
    "longitude": 77.594570
  }
  ```

---

## 4. Single Emergency Alert Contract

- Separate Panic and SOS buttons are strictly consolidated into one unified feature.
- **Trigger Alert:** `POST /api/v1/emergency/`
  ```json
  {
    "schedule": 104,
    "site": 5,
    "latitude": 12.971598,
    "longitude": 77.594566,
    "description": "Intruder observed attempting gate breach"
  }
  ```
- **Admin Response:** `POST /api/v1/emergency/{id}/respond/`
  ```json
  {
    "status": "ACKNOWLEDGED",
    "admin_response": "Mobile patrol unit 4 dispatched to gate. Seek safe cover."
  }
  ```
- Submitting guard receives immediate in-app notification; client for that site sees response live.

---

## 5. Standard Error Handling Convention

When the backend encounters validation or integrity violations, it returns structured JSON:
- `detail` (e.g., `{"detail": "Guard has an overlapping duty scheduled."}`)
- Field error lists (e.g., `{"scheduled_end_time": ["End time must be after start time."]}`)
- `non_field_errors`

Both `web/src/utils/validators.js` and `mobile` service callers pass all errors through `extractApiError()`, extracting human-readable messages to display in user-friendly banners and alerts.
