# API Test Cases — Security Agency Management System

**Engine:** Engine 4 — API Testing (Karthik)  
**Target API Base Prefix:** `/api/v1/`  
**Collection Format:** Postman Collection v2.1  
**Total Test Cases:** **200**

## Category Allocation Summary

| # | Category | Allocated Count | Case ID Range |
|---|---|---|---|
| 1 | Authentication and Authorization | 20 | `TC-AUTH-001` – `TC-AUTH-020` |
| 2 | Guard Management | 20 | `TC-GRD-001` – `TC-GRD-020` |
| 3 | Client and Site Management | 15 | `TC-CS-001` – `TC-CS-015` |
| 4 | Duty Scheduling | 20 | `TC-SCH-001` – `TC-SCH-020` |
| 5 | Attendance and GPS | 30 | `TC-ATT-001` – `TC-ATT-030` |
| 6 | Emergency Alerts | 20 | `TC-EMG-001` – `TC-EMG-020` |
| 7 | Incident Management | 15 | `TC-INC-001` – `TC-INC-015` |
| 8 | Request Management | 15 | `TC-REQ-001` – `TC-REQ-015` |
| 9 | Notifications | 15 | `TC-NTF-001` – `TC-NTF-015` |
| 10 | Client Access Restrictions | 15 | `TC-CLR-001` – `TC-CLR-015` |
| 11 | Integration and End-to-End API Testing | 15 | `TC-E2E-001` – `TC-E2E-015` |

| | **TOTAL** | **200** | |

---
## 01. Authentication and Authorization (20 Cases)

| Test Case ID | Test Name | Method & Endpoint | Preconditions | Expected Status | Expected Result |
|---|---|---|---|---|---|
| `TC-AUTH-001` | Public Health Check | `GET /api/v1/health/` | Backend server is running. | `200` | Returns 200 OK with data.status == 'ok'. |
| `TC-AUTH-002` | Admin Login Success | `POST /api/v1/auth/login/` | Active Admin user exists in database. | `200` | Returns 200 OK with access token, refresh token, and user.role == 'ADMIN'. |
| `TC-AUTH-003` | Client Login Success | `POST /api/v1/auth/login/` | Active Client user exists ({{CLIENT_USERNAME}}). | `200` | Returns 200 OK with user.role == 'CLIENT' and non-null user.client_id. |
| `TC-AUTH-004` | Guard Login Success | `POST /api/v1/auth/login/` | Active Guard user exists ({{GUARD_USERNAME}}). | `200` | Returns 200 OK with user.role == 'GUARD' and non-null user.guard_id. |
| `TC-AUTH-005` | Login Failure - Incorrect Password | `POST /api/v1/auth/login/` | Admin username exists. | `401` | Returns 401 Unauthorized. |
| `TC-AUTH-006` | Login Failure - Non-Existent User | `POST /api/v1/auth/login/` | Username does not exist. | `401` | Returns 401 Unauthorized. |
| `TC-AUTH-007` | Login Validation - Missing Credentials | `POST /api/v1/auth/login/` | None. | `400` | Returns 400 Bad Request with field validation errors. |
| `TC-AUTH-008` | Login Failure - Inactive User Account | `POST /api/v1/auth/login/` | Deactivated Guard/Client user exists ({{INACTIVE_USERNAME}}). | `401` | Returns 401 Unauthorized rejecting inactive account. |
| `TC-AUTH-009` | Get Current Authenticated User Profile | `GET /api/v1/auth/me/` | Valid ADMIN_TOKEN available. | `200` | Returns 200 OK with user summary excluding password. |
| `TC-AUTH-010` | Update Own Basic Profile | `PATCH /api/v1/auth/me/` | Valid ADMIN_TOKEN available. | `200` | Returns 200 OK with updated first_name and last_name. |
| `TC-AUTH-011` | Unauthenticated Access Rejected | `GET /api/v1/auth/me/` | None. | `401` | Returns 401 Unauthorized. |
| `TC-AUTH-012` | Malformed Invalid JWT Rejected | `GET /api/v1/auth/me/` | None. | `401` | Returns 401 Unauthorized. |
| `TC-AUTH-013` | Expired JWT Rejected | `GET /api/v1/auth/me/` | EXPIRED_TOKEN environment variable holds an expired JWT. | `401` | Returns 401 Unauthorized for expired token. |
| `TC-AUTH-014` | Refresh Access Token & Rotate Refresh Token | `POST /api/v1/auth/refresh/` | Valid GUARD_REFRESH_TOKEN exists from TC-AUTH-004. | `200` | Returns 200 OK with new access and refresh tokens; old refresh token is blacklisted. |
| `TC-AUTH-015` | Blacklisted Refresh Token Reuse Rejected | `POST /api/v1/auth/refresh/` | TC-AUTH-014 rotated GUARD_REFRESH_TOKEN. | `401` | Returns 401 Unauthorized because token is blacklisted. |
| `TC-AUTH-016` | Change Password Validation - Wrong Current Password | `POST /api/v1/auth/change-password/` | Valid GUARD_TOKEN available. | `400` | Returns 400 Bad Request with current_password error. |
| `TC-AUTH-017` | Change Password Success | `POST /api/v1/auth/change-password/` | TEMP_USER_USERNAME and TEMP_USER_PASSWORD exist. | `200` | Returns 200 OK confirming password updated. |
| `TC-AUTH-018` | Logout Blacklists Refresh Token | `POST /api/v1/auth/logout/` | TEMP_USER_TOKEN and TEMP_USER_REFRESH_TOKEN available. | `200` | Returns 200 OK and blacklists the refresh token. |
| `TC-AUTH-019` | Admin List System Users | `GET /api/v1/auth/users/?role=GUARD&is_active=true` | Valid ADMIN_TOKEN available. | `200` | Returns 200 OK paginated list of active Guard users. |
| `TC-AUTH-020` | Role Permission Violation - Guard Accessing Admin Users List | `GET /api/v1/auth/users/` | Valid GUARD_TOKEN available. | `403` | Returns 403 Forbidden. |

---
## 02. Guard Management (20 Cases)

| Test Case ID | Test Name | Method & Endpoint | Preconditions | Expected Status | Expected Result |
|---|---|---|---|---|---|
| `TC-GRD-001` | Admin Create Guard Success | `POST /api/v1/guards/` | Valid ADMIN_TOKEN. | `201` | Returns 201 Created with created Guard profile and is_active=true. |
| `TC-GRD-002` | Admin Create Secondary Guard for Isolation Tests | `POST /api/v1/guards/` | Valid ADMIN_TOKEN. | `201` | Returns 201 Created and stores GUARD2_ID. |
| `TC-GRD-003` | Create Guard Validation - Missing Required Fields | `POST /api/v1/guards/` | Valid ADMIN_TOKEN. | `400` | Returns 400 Bad Request with full_name and phone_number errors. |
| `TC-GRD-004` | Create Guard Validation - Duplicate Username | `POST /api/v1/guards/` | NEW_GUARD_USERNAME exists from TC-GRD-001. | `400` | Returns 400 Bad Request rejecting duplicate username. |
| `TC-GRD-005` | Create Guard Validation - Duplicate Email | `POST /api/v1/guards/` | NEW_GUARD_EMAIL exists from TC-GRD-001. | `400` | Returns 400 Bad Request rejecting duplicate email. |
| `TC-GRD-006` | Create Guard Validation - Weak Password Rejected | `POST /api/v1/guards/` | Valid ADMIN_TOKEN. | `400` | Returns 400 Bad Request with password validation failure. |
| `TC-GRD-007` | Admin List All Guards Paginated | `GET /api/v1/guards/?page=1&page_size=20` | Valid ADMIN_TOKEN. | `200` | Returns 200 OK with pagination metadata and results array. |
| `TC-GRD-008` | Admin Search and Filter Active Guards | `GET /api/v1/guards/?is_active=true&search=Arjun` | Valid ADMIN_TOKEN and NEW_GUARD exists. | `200` | Returns 200 OK with matching active guard(s). |
| `TC-GRD-009` | Admin Retrieve Single Guard Detail | `GET /api/v1/guards/{{NEW_GUARD_ID}}/` | NEW_GUARD_ID exists. | `200` | Returns 200 OK with full guard fields. |
| `TC-GRD-010` | Retrieve Non-Existent Guard Returns 404 | `GET /api/v1/guards/999999/` | Valid ADMIN_TOKEN. | `404` | Returns 404 Not Found. |
| `TC-GRD-011` | Admin Update Guard Profile | `PATCH /api/v1/guards/{{NEW_GUARD_ID}}/` | NEW_GUARD_ID exists. | `200` | Returns 200 OK with updated phone_number and address. |
| `TC-GRD-012` | Admin Deactivate Guard Account | `POST /api/v1/guards/{{NEW_GUARD_ID}}/deactivate/` | NEW_GUARD_ID is active. | `200` | Returns 200 OK with is_active=false and user_is_active=false. |
| `TC-GRD-013` | Deactivated Guard Login Rejected | `POST /api/v1/auth/login/` | NEW_GUARD_ID was deactivated in TC-GRD-012. | `401` | Returns 401 Unauthorized. |
| `TC-GRD-014` | Admin Reactivate Guard Account | `POST /api/v1/guards/{{NEW_GUARD_ID}}/activate/` | NEW_GUARD_ID is inactive. | `200` | Returns 200 OK with is_active=true. |
| `TC-GRD-015` | Guard View Own Profile via /me/ | `GET /api/v1/guards/me/` | Valid GUARD_TOKEN available. | `200` | Returns 200 OK matching GUARD_ID. |
| `TC-GRD-016` | Guard Cannot View Another Guard's Profile | `GET /api/v1/guards/{{NEW_GUARD_ID}}/` | GUARD_TOKEN and NEW_GUARD_ID belong to different guards. | `404` | Returns 404 Not Found due to queryset isolation. |
| `TC-GRD-017` | Guard Cannot Create Another Guard | `POST /api/v1/guards/` | Valid GUARD_TOKEN. | `403` | Returns 403 Forbidden. |
| `TC-GRD-018` | Guard Cannot Update Own Guard Record | `PATCH /api/v1/guards/{{GUARD_ID}}/` | Valid GUARD_TOKEN. | `403` | Returns 403 Forbidden. |
| `TC-GRD-019` | Client Cannot Create or Deactivate Guard | `POST /api/v1/guards/` | Valid CLIENT_TOKEN. | `403` | Returns 403 Forbidden. |
| `TC-GRD-020` | Hard Delete Guard Blocked | `DELETE /api/v1/guards/{{NEW_GUARD_ID}}/` | Valid ADMIN_TOKEN. | `405` | Returns 405 Method Not Allowed preserving historical integrity. |

---
## 03. Client and Site Management (15 Cases)

| Test Case ID | Test Name | Method & Endpoint | Preconditions | Expected Status | Expected Result |
|---|---|---|---|---|---|
| `TC-CS-001` | Admin Create Secondary Client Success | `POST /api/v1/clients/` | Valid ADMIN_TOKEN. | `201` | Returns 201 Created and saves CLIENT2_ID. |
| `TC-CS-002` | Create Client Validation - Missing Company Name | `POST /api/v1/clients/` | Valid ADMIN_TOKEN. | `400` | Returns 400 Bad Request with company_name validation error. |
| `TC-CS-003` | Create Client Validation - Duplicate Username | `POST /api/v1/clients/` | CLIENT2_USERNAME exists. | `400` | Returns 400 Bad Request rejecting duplicate username. |
| `TC-CS-004` | Admin List and Filter Active Clients | `GET /api/v1/clients/?is_active=true` | Valid ADMIN_TOKEN. | `200` | Returns 200 OK paginated list of active clients. |
| `TC-CS-005` | Admin Update Client Details | `PATCH /api/v1/clients/{{CLIENT2_ID}}/` | CLIENT2_ID exists. | `200` | Returns 200 OK with updated contact fields. |
| `TC-CS-006` | Admin Deactivate Client Account | `POST /api/v1/clients/{{CLIENT2_ID}}/deactivate/` | CLIENT2_ID is active. | `200` | Returns 200 OK with is_active=false. |
| `TC-CS-007` | Cannot Create Site for Inactive Client | `POST /api/v1/sites/` | CLIENT2_ID is inactive from TC-CS-006. | `400` | Returns 400 Bad Request rejecting inactive client. |
| `TC-CS-008` | Admin Reactivate Client Account | `POST /api/v1/clients/{{CLIENT2_ID}}/activate/` | CLIENT2_ID is inactive. | `200` | Returns 200 OK with is_active=true. |
| `TC-CS-009` | Admin Create Site for Primary Client | `POST /api/v1/sites/` | CLIENT_ID is active. | `201` | Returns 201 Created and saves SITE_ID. |
| `TC-CS-010` | Admin Create Site for Secondary Client | `POST /api/v1/sites/` | CLIENT2_ID is active. | `201` | Returns 201 Created and saves SITE2_ID. |
| `TC-CS-011` | Create Site Validation - Duplicate Site Name for Same Client | `POST /api/v1/sites/` | SITE_NAME exists for CLIENT_ID. | `400` | Returns 400 Bad Request with duplicate site_name error. |
| `TC-CS-012` | Create Site Validation - Invalid GPS Coordinates | `POST /api/v1/sites/` | Valid ADMIN_TOKEN. | `400` | Returns 400 Bad Request with latitude bounds error. |
| `TC-CS-013` | Create Site Validation - Non-Positive Geofence Radius | `POST /api/v1/sites/` | Valid ADMIN_TOKEN. | `400` | Returns 400 Bad Request rejecting zero geofence_radius. |
| `TC-CS-014` | Admin Update Site Geofence Radius | `PATCH /api/v1/sites/{{SITE2_ID}}/` | SITE2_ID exists. | `200` | Returns 200 OK with updated geofence_radius. |
| `TC-CS-015` | Hard Delete Site Blocked | `DELETE /api/v1/sites/{{SITE2_ID}}/` | SITE2_ID exists. | `405` | Returns 405 Method Not Allowed. |

---
## 04. Duty Scheduling (20 Cases)

| Test Case ID | Test Name | Method & Endpoint | Preconditions | Expected Status | Expected Result |
|---|---|---|---|---|---|
| `TC-SCH-001` | Admin Create Active Duty Schedule Success | `POST /api/v1/schedules/` | GUARD_ID, CLIENT_ID, SITE_ID are active. | `201` | Returns 201 Created with status == 'SCHEDULED' and saves SCHEDULE_ID. |
| `TC-SCH-002` | Admin Create Non-Overlapping Future Schedule Today | `POST /api/v1/schedules/` | GUARD_ID, CLIENT_ID, SITE_ID are active. | `201` | Returns 201 Created and saves FUTURE_SCHEDULE_ID. |
| `TC-SCH-003` | Create Schedule Validation - Missing Required Fields | `POST /api/v1/schedules/` | Valid ADMIN_TOKEN. | `400` | Returns 400 Bad Request with required field errors. |
| `TC-SCH-004` | Create Schedule Validation - End Time Not After Start Time | `POST /api/v1/schedules/` | Valid GUARD_ID, CLIENT_ID, SITE_ID. | `400` | Returns 400 Bad Request rejecting invalid time range. |
| `TC-SCH-005` | Create Schedule Validation - Site Belongs to Different Client | `POST /api/v1/schedules/` | CLIENT_ID and SITE2_ID belong to different clients. | `400` | Returns 400 Bad Request rejecting client-site mismatch. |
| `TC-SCH-006` | Create Schedule Validation - Overlapping Duty Rejected | `POST /api/v1/schedules/` | SCHEDULE_ID exists for GUARD_ID. | `400` | Returns 400 Bad Request rejecting overlapping duty. |
| `TC-SCH-007` | Create Schedule Validation - Initial Status CANCELLED Rejected | `POST /api/v1/schedules/` | Valid GUARD_ID, CLIENT_ID, SITE_ID. | `400` | Returns 400 Bad Request. |
| `TC-SCH-008` | Create Schedule Validation - Non-Existent Foreign Key | `POST /api/v1/schedules/` | Valid ADMIN_TOKEN. | `400` | Returns 400 Bad Request. |
| `TC-SCH-009` | Create Schedule Validation - Inactive Guard Rejected | `POST /api/v1/schedules/` | INACTIVE_GUARD_ID is deactivated. | `400` | Returns 400 Bad Request rejecting inactive guard. |
| `TC-SCH-010` | Admin List and Filter Schedules | `GET /api/v1/schedules/?guard={{GUARD_ID}}&status=SCHEDULED` | SCHEDULE_ID exists. | `200` | Returns 200 OK paginated schedule list. |
| `TC-SCH-011` | Admin Retrieve Single Schedule | `GET /api/v1/schedules/{{SCHEDULE_ID}}/` | SCHEDULE_ID exists. | `200` | Returns 200 OK with guard_name, client_name, site_name. |
| `TC-SCH-012` | Admin Update Non-Overlapping Schedule | `PATCH /api/v1/schedules/{{FUTURE_SCHEDULE_ID}}/` | FUTURE_SCHEDULE_ID has no attendance. | `200` | Returns 200 OK with updated duty_date. |
| `TC-SCH-013` | Admin Update Schedule Blocked on Overlap | `PATCH /api/v1/schedules/{{FUTURE_SCHEDULE_ID}}/` | SCHEDULE_ID exists on TODAY_DATE. | `400` | Returns 400 Bad Request rejecting overlapping update. |
| `TC-SCH-014` | Admin Cancel Duty Schedule | `POST /api/v1/schedules/{{FUTURE_SCHEDULE_ID}}/cancel/` | FUTURE_SCHEDULE_ID is SCHEDULED and has no attendance. | `200` | Returns 200 OK with status == 'CANCELLED' and saves CANCELLED_SCHEDULE_ID. |
| `TC-SCH-015` | Cancel Already Cancelled Schedule Rejected | `POST /api/v1/schedules/{{CANCELLED_SCHEDULE_ID}}/cancel/` | CANCELLED_SCHEDULE_ID is CANCELLED. | `400` | Returns 400 Bad Request. |
| `TC-SCH-016` | Update Cancelled Schedule Rejected | `PATCH /api/v1/schedules/{{CANCELLED_SCHEDULE_ID}}/` | CANCELLED_SCHEDULE_ID is CANCELLED. | `400` | Returns 400 Bad Request. |
| `TC-SCH-017` | Guard View Own Schedules via by-guard | `GET /api/v1/schedules/by-guard/{{GUARD_ID}}/` | Valid GUARD_TOKEN and SCHEDULE_ID exists. | `200` | Returns 200 OK with Guard's own schedules. |
| `TC-SCH-018` | Admin View Schedules by Site | `GET /api/v1/schedules/by-site/{{SITE_ID}}/` | Valid ADMIN_TOKEN. | `200` | Returns 200 OK with site schedules. |
| `TC-SCH-019` | Guard Cannot Create Duty Schedule | `POST /api/v1/schedules/` | Valid GUARD_TOKEN. | `403` | Returns 403 Forbidden. |
| `TC-SCH-020` | Hard Delete Schedule Blocked | `DELETE /api/v1/schedules/{{SCHEDULE_ID}}/` | SCHEDULE_ID exists. | `405` | Returns 405 Method Not Allowed. |

---
## 05. Attendance and GPS (30 Cases)

| Test Case ID | Test Name | Method & Endpoint | Preconditions | Expected Status | Expected Result |
|---|---|---|---|---|---|
| `TC-ATT-001` | Check-In Validation - Missing GPS Coordinates | `POST /api/v1/attendance/check-in/` | Valid GUARD_TOKEN and SCHEDULE_ID. | `400` | Returns 400 Bad Request with latitude/longitude errors. |
| `TC-ATT-002` | Check-In Validation - Missing schedule_id | `POST /api/v1/attendance/check-in/` | Valid GUARD_TOKEN. | `400` | Returns 400 Bad Request with schedule_id error. |
| `TC-ATT-003` | Check-In Validation - Invalid Latitude Out of Bounds | `POST /api/v1/attendance/check-in/` | Valid GUARD_TOKEN and SCHEDULE_ID. | `400` | Returns 400 Bad Request rejecting invalid latitude. |
| `TC-ATT-004` | Check-In Validation - Invalid Longitude Out of Bounds | `POST /api/v1/attendance/check-in/` | Valid GUARD_TOKEN and SCHEDULE_ID. | `400` | Returns 400 Bad Request rejecting invalid longitude. |
| `TC-ATT-005` | Check-In Validation - Non-Numeric GPS Coordinates | `POST /api/v1/attendance/check-in/` | Valid GUARD_TOKEN and SCHEDULE_ID. | `400` | Returns 400 Bad Request. |
| `TC-ATT-006` | Check-In Rejected - Outside Site Geofence | `POST /api/v1/attendance/check-in/` | SCHEDULE_ID is active at SITE_ID (12.9716, 77.5946, radius 100m). | `400` | Returns 400 Bad Request with geofence distance error. |
| `TC-ATT-007` | Check-In Rejected - Cancelled Duty Schedule | `POST /api/v1/attendance/check-in/` | CANCELLED_SCHEDULE_ID has status CANCELLED. | `400` | Returns 400 Bad Request rejecting cancelled schedule. |
| `TC-ATT-008` | Check-In Rejected - Non-Existent Schedule | `POST /api/v1/attendance/check-in/` | Valid GUARD_TOKEN. | `400` | Returns 400 Bad Request. |
| `TC-ATT-009` | Check-In Rejected - Another Guard's Schedule | `POST /api/v1/attendance/check-in/` | GUARD2_TOKEN belongs to GUARD2_ID. | `403` | Returns 403 Forbidden. |
| `TC-ATT-010` | Check-In Rejected - Wrong Date (Tomorrow's Schedule) | `POST /api/v1/attendance/check-in/` | TOMORROW_SCHEDULE_ID exists for GUARD_ID. | `400` | Returns 400 Bad Request indicating schedule is not for today. |
| `TC-ATT-011` | Check-In Rejected - Too Early Before Shift Window | `POST /api/v1/attendance/check-in/` | EARLY_SCHEDULE_ID exists for GUARD_ID. | `400` | Returns 400 Bad Request indicating too early to check in. |
| `TC-ATT-012` | Check-In Rejected - Admin Role Forbidden | `POST /api/v1/attendance/check-in/` | Valid ADMIN_TOKEN. | `403` | Returns 403 Forbidden. |
| `TC-ATT-013` | Check-In Rejected - Client Role Forbidden | `POST /api/v1/attendance/check-in/` | Valid CLIENT_TOKEN. | `403` | Returns 403 Forbidden. |
| `TC-ATT-014` | Guard Check-In Success (PRESENT) & Server Clock Authority | `POST /api/v1/attendance/check-in/` | SCHEDULE_ID active now; no attendance yet. | `201` | Returns 201 Created with status == 'PRESENT', geofence_verification.verified == true, and server check_in_time. |
| `TC-ATT-015` | Duplicate Check-In Rejected for Same Schedule | `POST /api/v1/attendance/check-in/` | ATTENDANCE_ID already exists for SCHEDULE_ID. | `400` | Returns 400 Bad Request preventing duplicate check-in. |
| `TC-ATT-016` | Check-In Blocked While Active Session Unclosed | `POST /api/v1/attendance/check-in/` | GUARD_ID has open ATTENDANCE_ID and SECOND_ACTIVE_SCHEDULE_ID. | `400` | Returns 400 Bad Request blocking concurrent active check-in. |
| `TC-ATT-017` | Guard Check-Out Rejected - Outside Site Geofence | `POST /api/v1/attendance/check-out/` | ATTENDANCE_ID is checked in and not yet checked out. | `400` | Returns 400 Bad Request with geofence error. |
| `TC-ATT-018` | Guard Check-Out Rejected - Another Guard's Attendance | `POST /api/v1/attendance/check-out/` | ATTENDANCE_ID belongs to GUARD_ID. | `403` | Returns 403 Forbidden. |
| `TC-ATT-019` | Guard Check-Out Success & Duration Calculation | `POST /api/v1/attendance/check-out/` | ATTENDANCE_ID is open. | `200` | Returns 200 OK with non-null check_out_time, working_duration, and working_duration_minutes. |
| `TC-ATT-020` | Duplicate Check-Out Rejected | `POST /api/v1/attendance/check-out/` | ATTENDANCE_ID was checked out in TC-ATT-019. | `400` | Returns 400 Bad Request preventing duplicate check-out. |
| `TC-ATT-021` | Check-Out Rejected - No Active Check-In Session | `POST /api/v1/attendance/check-out/` | GUARD2 has no open attendance. | `400` | Returns 400 Bad Request indicating no active check-in found. |
| `TC-ATT-022` | Guard Late Check-In Calculates LATE Status | `POST /api/v1/attendance/check-in/` | LATE_SCHEDULE_ID exists for GUARD2 at SITE2_ID starting >15m ago. | `201` | Returns 201 Created with status == 'LATE' and saves GUARD2_ATTENDANCE_ID. |
| `TC-ATT-023` | Guard View Own Attendance History | `GET /api/v1/attendance/my-attendance/` | ATTENDANCE_ID exists for GUARD_ID. | `200` | Returns 200 OK paginated list containing only GUARD_ID's attendance. |
| `TC-ATT-024` | Admin View and Filter All Attendance Records | `GET /api/v1/attendance/?status=PRESENT&site={{SITE_ID}}` | ATTENDANCE_ID exists. | `200` | Returns 200 OK paginated list of matching attendance records. |
| `TC-ATT-025` | Admin Retrieve Single Attendance Record | `GET /api/v1/attendance/{{ATTENDANCE_ID}}/` | ATTENDANCE_ID exists. | `200` | Returns 200 OK with ATTENDANCE_ID details. |
| `TC-ATT-026` | Guard Cannot View Another Guard's Attendance Detail | `GET /api/v1/attendance/{{GUARD2_ATTENDANCE_ID}}/` | GUARD2_ATTENDANCE_ID belongs to GUARD2. | `404` | Returns 404 Not Found due to queryset isolation. |
| `TC-ATT-027` | Attendance Immutability - Manual POST Create Blocked | `POST /api/v1/attendance/` | Valid ADMIN_TOKEN. | `405` | Returns 405 Method Not Allowed. |
| `TC-ATT-028` | Attendance Immutability - Manual PATCH Edit Blocked | `PATCH /api/v1/attendance/{{ATTENDANCE_ID}}/` | ATTENDANCE_ID exists. | `405` | Returns 405 Method Not Allowed. |
| `TC-ATT-029` | Attendance Immutability - Manual DELETE Blocked | `DELETE /api/v1/attendance/{{ATTENDANCE_ID}}/` | ATTENDANCE_ID exists. | `405` | Returns 405 Method Not Allowed. |
| `TC-ATT-030` | Schedule Cancel Blocked Once Attendance Exists | `POST /api/v1/schedules/{{SCHEDULE_ID}}/cancel/` | ATTENDANCE_ID exists for SCHEDULE_ID. | `400` | Returns 400 Bad Request protecting schedule with attendance. |

---
## 06. Emergency Alerts (20 Cases)

| Test Case ID | Test Name | Method & Endpoint | Preconditions | Expected Status | Expected Result |
|---|---|---|---|---|---|
| `TC-EMG-001` | Guard Submit Emergency Alert Success (Explicit Schedule) | `POST /api/v1/emergency-alerts/` | SECOND_ACTIVE_SCHEDULE_ID is active for GUARD_ID. | `201` | Returns 201 Created with status == 'PENDING' and saves ALERT_ID. |
| `TC-EMG-002` | Guard Submit Emergency Alert Auto-Resolving Active Duty | `POST /api/v1/emergency-alerts/` | GUARD_ID has active duty now at SITE_ID. | `201` | Returns 201 Created with auto-populated site and schedule; saves ALERT2_ID. |
| `TC-EMG-003` | Submit Alert Validation - Missing GPS Coordinates | `POST /api/v1/emergency-alerts/` | Valid GUARD_TOKEN. | `400` | Returns 400 Bad Request requiring coordinates. |
| `TC-EMG-004` | Submit Alert Validation - Invalid GPS Coordinates | `POST /api/v1/emergency-alerts/` | Valid GUARD_TOKEN. | `400` | Returns 400 Bad Request. |
| `TC-EMG-005` | Submit Alert Rejected - Outside Site Geofence | `POST /api/v1/emergency-alerts/` | SECOND_ACTIVE_SCHEDULE_ID active at SITE_ID. | `400` | Returns 400 Bad Request with geofence error. |
| `TC-EMG-006` | Submit Alert Rejected - Site Mismatched with Schedule | `POST /api/v1/emergency-alerts/` | SITE2_ID != SECOND_ACTIVE_SCHEDULE_ID.site. | `400` | Returns 400 Bad Request. |
| `TC-EMG-007` | Submit Alert Rejected - Cancelled Duty Schedule | `POST /api/v1/emergency-alerts/` | CANCELLED_SCHEDULE_ID is cancelled. | `400` | Returns 400 Bad Request. |
| `TC-EMG-008` | Submit Alert Rejected - Another Guard's Schedule | `POST /api/v1/emergency-alerts/` | SECOND_ACTIVE_SCHEDULE_ID belongs to GUARD_ID. | `403` | Returns 403 Forbidden. |
| `TC-EMG-009` | Submit Alert Rejected - Admin Role Cannot Submit | `POST /api/v1/emergency-alerts/` | Valid ADMIN_TOKEN. | `403` | Returns 403 Forbidden. |
| `TC-EMG-010` | Guard View Own Emergency Alerts | `GET /api/v1/emergency-alerts/` | ALERT_ID submitted by GUARD_ID. | `200` | Returns 200 OK with alerts belonging only to GUARD_ID. |
| `TC-EMG-011` | Guard Cannot View Another Guard's Alert | `GET /api/v1/emergency-alerts/{{GUARD2_ALERT_ID}}/` | GUARD2_ALERT_ID belongs to GUARD2 at SITE2_ID. | `404` | Returns 404 Not Found. |
| `TC-EMG-012` | Admin List and Filter Emergency Alerts | `GET /api/v1/emergency-alerts/?status=PENDING&site={{SITE_ID}}` | ALERT_ID exists in PENDING status. | `200` | Returns 200 OK paginated list of pending alerts. |
| `TC-EMG-013` | Admin Acknowledge Emergency Alert | `POST /api/v1/emergency-alerts/{{ALERT_ID}}/respond/` | ALERT_ID is PENDING. | `200` | Returns 200 OK, updates status to ACKNOWLEDGED, and triggers Guard notification. |
| `TC-EMG-014` | Admin Respond Validation - Blank Response Rejected | `POST /api/v1/emergency-alerts/{{ALERT_ID}}/respond/` | ALERT_ID exists. | `400` | Returns 400 Bad Request. |
| `TC-EMG-015` | Admin Respond Validation - Invalid Status Rejected | `POST /api/v1/emergency-alerts/{{ALERT_ID}}/respond/` | ALERT_ID exists. | `400` | Returns 400 Bad Request. |
| `TC-EMG-016` | Admin Resolve Emergency Alert | `POST /api/v1/emergency-alerts/{{ALERT_ID}}/respond/` | ALERT_ID is ACKNOWLEDGED. | `200` | Returns 200 OK with status == 'RESOLVED'. |
| `TC-EMG-017` | Resolved Emergency Alert Cannot Revert Status | `POST /api/v1/emergency-alerts/{{ALERT_ID}}/respond/` | ALERT_ID is RESOLVED. | `400` | Returns 400 Bad Request preventing status regression. |
| `TC-EMG-018` | Guard Cannot Respond to Own Emergency Alert | `POST /api/v1/emergency-alerts/{{ALERT2_ID}}/respond/` | ALERT2_ID exists. | `403` | Returns 403 Forbidden. |
| `TC-EMG-019` | Emergency Alert Hard Delete Blocked | `DELETE /api/v1/emergency-alerts/{{ALERT_ID}}/` | ALERT_ID exists. | `405` | Returns 405 Method Not Allowed. |
| `TC-EMG-020` | Merged Feature Verification - Legacy /api/v1/panic/ Absent | `GET /api/v1/panic/` | Valid GUARD_TOKEN. | `404` | Returns 404 Not Found confirming unified Emergency Alert feature. |

---
## 07. Incident Management (15 Cases)

| Test Case ID | Test Name | Method & Endpoint | Preconditions | Expected Status | Expected Result |
|---|---|---|---|---|---|
| `TC-INC-001` | Guard Submit Incident Report Success | `POST /api/v1/incidents/` | SECOND_ACTIVE_SCHEDULE_ID active now for GUARD_ID. | `201` | Returns 201 Created with status == 'SUBMITTED' and saves INCIDENT_ID. |
| `TC-INC-002` | Guard Submit Incident Auto-Resolving Site/Schedule | `POST /api/v1/incidents/` | GUARD_ID has active duty now. | `201` | Returns 201 Created and saves INCIDENT2_ID. |
| `TC-INC-003` | Submit Incident Validation - Missing Title and Description | `POST /api/v1/incidents/` | Valid GUARD_TOKEN. | `400` | Returns 400 Bad Request. |
| `TC-INC-004` | Submit Incident Validation - Whitespace-Only Title | `POST /api/v1/incidents/` | Valid GUARD_TOKEN. | `400` | Returns 400 Bad Request. |
| `TC-INC-005` | Submit Incident Validation - Missing GPS Coordinates | `POST /api/v1/incidents/` | Valid GUARD_TOKEN. | `400` | Returns 400 Bad Request. |
| `TC-INC-006` | Submit Incident Rejected - Outside Site Geofence | `POST /api/v1/incidents/` | Active duty at SITE_ID. | `400` | Returns 400 Bad Request with geofence error. |
| `TC-INC-007` | Submit Incident Rejected - Admin Role Forbidden | `POST /api/v1/incidents/` | Valid ADMIN_TOKEN. | `403` | Returns 403 Forbidden. |
| `TC-INC-008` | Guard View Own Incidents | `GET /api/v1/incidents/` | INCIDENT_ID exists. | `200` | Returns 200 OK paginated list scoped to GUARD_ID. |
| `TC-INC-009` | Guard Cannot View Another Guard's Incident | `GET /api/v1/incidents/{{GUARD2_INCIDENT_ID}}/` | GUARD2_INCIDENT_ID belongs to GUARD2 at SITE2_ID. | `404` | Returns 404 Not Found. |
| `TC-INC-010` | Admin List and Filter Incidents | `GET /api/v1/incidents/?status=SUBMITTED&site={{SITE_ID}}` | INCIDENT_ID is SUBMITTED. | `200` | Returns 200 OK paginated list. |
| `TC-INC-011` | Admin Respond to Incident -> RESPONDED | `POST /api/v1/incidents/{{INCIDENT_ID}}/respond/` | INCIDENT_ID is SUBMITTED. | `200` | Returns 200 OK, status == 'RESPONDED', and notifies Guard. |
| `TC-INC-012` | Admin Incident Respond Validation - Invalid Status | `POST /api/v1/incidents/{{INCIDENT_ID}}/respond/` | INCIDENT_ID exists. | `400` | Returns 400 Bad Request. |
| `TC-INC-013` | Admin Resolve Incident -> RESOLVED | `POST /api/v1/incidents/{{INCIDENT_ID}}/respond/` | INCIDENT_ID is RESPONDED. | `200` | Returns 200 OK with status == 'RESOLVED'. |
| `TC-INC-014` | Resolved Incident Cannot Revert to RESPONDED | `POST /api/v1/incidents/{{INCIDENT_ID}}/respond/` | INCIDENT_ID is RESOLVED. | `400` | Returns 400 Bad Request. |
| `TC-INC-015` | Guard Cannot Respond to Incident | `POST /api/v1/incidents/{{INCIDENT2_ID}}/respond/` | INCIDENT2_ID exists. | `403` | Returns 403 Forbidden. |

---
## 08. Request Management (15 Cases)

| Test Case ID | Test Name | Method & Endpoint | Preconditions | Expected Status | Expected Result |
|---|---|---|---|---|---|
| `TC-REQ-001` | Guard Submit Request Success | `POST /api/v1/requests/` | SECOND_ACTIVE_SCHEDULE_ID active now for GUARD_ID. | `201` | Returns 201 Created with status == 'SUBMITTED' and saves REQUEST_ID. |
| `TC-REQ-002` | Guard Submit Request Auto-Resolving Active Duty | `POST /api/v1/requests/` | GUARD_ID has active duty now. | `201` | Returns 201 Created and saves REQUEST2_ID. |
| `TC-REQ-003` | Submit Request Validation - Missing Title and Description | `POST /api/v1/requests/` | Valid GUARD_TOKEN. | `400` | Returns 400 Bad Request. |
| `TC-REQ-004` | Submit Request Validation - Blank Whitespace Description | `POST /api/v1/requests/` | Valid GUARD_TOKEN. | `400` | Returns 400 Bad Request. |
| `TC-REQ-005` | Submit Request Validation - Missing GPS Coordinates | `POST /api/v1/requests/` | Valid GUARD_TOKEN. | `400` | Returns 400 Bad Request. |
| `TC-REQ-006` | Submit Request Rejected - Outside Site Geofence | `POST /api/v1/requests/` | Active duty at SITE_ID. | `400` | Returns 400 Bad Request with geofence error. |
| `TC-REQ-007` | Submit Request Rejected - Guard Has No Active Duty | `POST /api/v1/requests/` | NEW_GUARD_TOKEN has no active duty today. | `400` | Returns 400 Bad Request requiring active assigned duty. |
| `TC-REQ-008` | Submit Request Rejected - Admin Role Forbidden | `POST /api/v1/requests/` | Valid ADMIN_TOKEN. | `403` | Returns 403 Forbidden. |
| `TC-REQ-009` | Guard View Own Requests | `GET /api/v1/requests/` | REQUEST_ID exists. | `200` | Returns 200 OK paginated list scoped to GUARD_ID. |
| `TC-REQ-010` | Admin List and Filter Requests | `GET /api/v1/requests/?status=SUBMITTED&client={{CLIENT_ID}}` | REQUEST_ID is SUBMITTED. | `200` | Returns 200 OK paginated list. |
| `TC-REQ-011` | Admin Respond to Request -> RESPONDED | `POST /api/v1/requests/{{REQUEST_ID}}/respond/` | REQUEST_ID is SUBMITTED. | `200` | Returns 200 OK, status == 'RESPONDED', and notifies Guard. |
| `TC-REQ-012` | Admin Request Respond Validation - Missing admin_response | `POST /api/v1/requests/{{REQUEST_ID}}/respond/` | REQUEST_ID exists. | `400` | Returns 400 Bad Request. |
| `TC-REQ-013` | Admin Resolve Request -> RESOLVED | `POST /api/v1/requests/{{REQUEST_ID}}/respond/` | REQUEST_ID is RESPONDED. | `200` | Returns 200 OK with status == 'RESOLVED'. |
| `TC-REQ-014` | Resolved Request Cannot Revert Status | `POST /api/v1/requests/{{REQUEST_ID}}/respond/` | REQUEST_ID is RESOLVED. | `400` | Returns 400 Bad Request. |
| `TC-REQ-015` | Hard Delete Request Blocked | `DELETE /api/v1/requests/{{REQUEST_ID}}/` | REQUEST_ID exists. | `405` | Returns 405 Method Not Allowed. |

---
## 09. Notifications (15 Cases)

| Test Case ID | Test Name | Method & Endpoint | Preconditions | Expected Status | Expected Result |
|---|---|---|---|---|---|
| `TC-NTF-001` | Guard Receives Emergency Alert Notification | `GET /api/v1/notifications/?notification_type=EMERGENCY_ALERT` | Admin responded to ALERT_ID in TC-EMG-013/016. | `200` | Returns 200 OK with EMERGENCY_ALERT notification linked to ALERT_ID. |
| `TC-NTF-002` | Guard Receives Incident Notification | `GET /api/v1/notifications/?notification_type=INCIDENT` | Admin responded to INCIDENT_ID in TC-INC-011/013. | `200` | Returns 200 OK with INCIDENT notification. |
| `TC-NTF-003` | Guard Receives Request Notification | `GET /api/v1/notifications/?notification_type=REQUEST` | Admin responded to REQUEST_ID in TC-REQ-011/013. | `200` | Returns 200 OK with REQUEST notification. |
| `TC-NTF-004` | Guard Retrieve Single Notification Detail | `GET /api/v1/notifications/{{NOTIFICATION_ID}}/` | NOTIFICATION_ID belongs to GUARD_ID. | `200` | Returns 200 OK with notification fields. |
| `TC-NTF-005` | Guard Check Unread Notification Count | `GET /api/v1/notifications/unread-count/` | Guard has unread notifications. | `200` | Returns 200 OK with unread_count >= 1. |
| `TC-NTF-006` | Filter Notifications by Unread Status | `GET /api/v1/notifications/?is_read=false` | Guard has unread notifications. | `200` | Returns 200 OK where every item has is_read == false. |
| `TC-NTF-007` | Filter Notifications by Related Object Type and Date | `GET /api/v1/notifications/?related_object_type=incident&date_from={{TODAY_DATE}}` | Incident notifications created today. | `200` | Returns 200 OK matching filtered notifications. |
| `TC-NTF-008` | Guard Mark Single Notification as Read | `PATCH /api/v1/notifications/{{NOTIFICATION_ID}}/read/` | NOTIFICATION_ID is unread. | `200` | Returns 200 OK with is_read == true. |
| `TC-NTF-009` | Unread Count Decremented After Single Read | `GET /api/v1/notifications/unread-count/` | TC-NTF-008 marked 1 notification read. | `200` | Returns 200 OK with unread_count < INITIAL_UNREAD_COUNT. |
| `TC-NTF-010` | Guard Mark All Notifications as Read | `POST /api/v1/notifications/mark-all-read/` | Guard has at least 1 unread notification. | `200` | Returns 200 OK with marked_read_count >= 1. |
| `TC-NTF-011` | Unread Count Zero After Mark All Read | `GET /api/v1/notifications/unread-count/` | TC-NTF-010 succeeded. | `200` | Returns 200 OK with unread_count == 0. |
| `TC-NTF-012` | Notification Isolation - Admin Cannot Read Guard Notification | `GET /api/v1/notifications/{{NOTIFICATION_ID}}/` | NOTIFICATION_ID belongs to GUARD_ID. | `404` | Returns 404 Not Found because notifications are recipient-scoped. |
| `TC-NTF-013` | Notification Isolation - Another Guard Cannot Mark Read | `PATCH /api/v1/notifications/{{NOTIFICATION_ID}}/read/` | NOTIFICATION_ID belongs to GUARD_ID. | `404` | Returns 404 Not Found. |
| `TC-NTF-014` | Manual Notification Creation Blocked | `POST /api/v1/notifications/` | Valid ADMIN_TOKEN. | `405` | Returns 405 Method Not Allowed. |
| `TC-NTF-015` | Notification Deletion Blocked | `DELETE /api/v1/notifications/{{NOTIFICATION_ID}}/` | NOTIFICATION_ID belongs to GUARD_ID. | `405` | Returns 405 Method Not Allowed. |

---
## 10. Client Access Restrictions (15 Cases)

| Test Case ID | Test Name | Method & Endpoint | Preconditions | Expected Status | Expected Result |
|---|---|---|---|---|---|
| `TC-CLR-001` | Client Views Only Own Client Record | `GET /api/v1/clients/` | CLIENT_TOKEN and CLIENT2_ID both exist. | `200` | Returns 200 OK with count == 1 matching CLIENT_ID. |
| `TC-CLR-002` | Client Cannot Access Another Client by ID | `GET /api/v1/clients/{{CLIENT2_ID}}/` | CLIENT2_ID belongs to a different client. | `404` | Returns 404 Not Found enforcing client data isolation. |
| `TC-CLR-003` | Client Cannot Access Another Client's Site by ID | `GET /api/v1/sites/{{SITE2_ID}}/` | SITE2_ID belongs to CLIENT2_ID. | `404` | Returns 404 Not Found. |
| `TC-CLR-004` | Client Cannot Access Another Client's Schedule by ID | `GET /api/v1/schedules/{{LATE_SCHEDULE_ID}}/` | LATE_SCHEDULE_ID belongs to CLIENT2/SITE2. | `404` | Returns 404 Not Found. |
| `TC-CLR-005` | Client Cannot Query Another Client's Schedules via by-client | `GET /api/v1/schedules/by-client/{{CLIENT2_ID}}/` | CLIENT2_ID != CLIENT_ID. | `403` | Returns 403 Forbidden. |
| `TC-CLR-006` | Client Cannot Query Another Client's Schedules via by-site | `GET /api/v1/schedules/by-site/{{SITE2_ID}}/` | SITE2_ID belongs to CLIENT2. | `403` | Returns 403 Forbidden. |
| `TC-CLR-007` | Client Views Assigned Guard Summary Only | `GET /api/v1/guards/{{GUARD_ID}}/` | GUARD_ID is scheduled at CLIENT_ID's SITE_ID. | `200` | Returns 200 OK with id/full_name/phone_number/is_active, excluding address/date_of_birth/email. |
| `TC-CLR-008` | Client Cannot View Unassigned Guard | `GET /api/v1/guards/{{GUARD2_ID}}/` | GUARD2_ID has no schedule at CLIENT_ID's sites. | `404` | Returns 404 Not Found. |
| `TC-CLR-009` | Client Attendance List Viewing Forbidden | `GET /api/v1/attendance/` | Valid CLIENT_TOKEN. | `403` | Returns 403 Forbidden. |
| `TC-CLR-010` | Client Attendance Detail Viewing Forbidden | `GET /api/v1/attendance/{{ATTENDANCE_ID}}/` | ATTENDANCE_ID exists for CLIENT_ID's site. | `403` | Returns 403 Forbidden. |
| `TC-CLR-011` | Client Cannot Access Another Client's Emergency Alert | `GET /api/v1/emergency-alerts/{{CLIENT2_ALERT_ID}}/` | CLIENT2_ALERT_ID belongs to SITE2_ID (CLIENT2). | `404` | Returns 404 Not Found. |
| `TC-CLR-012` | Client Cannot Access Another Client's Incident | `GET /api/v1/incidents/{{CLIENT2_INCIDENT_ID}}/` | CLIENT2_INCIDENT_ID belongs to SITE2_ID (CLIENT2). | `404` | Returns 404 Not Found. |
| `TC-CLR-013` | Client Cannot Access Another Client's Request | `GET /api/v1/requests/{{CLIENT2_REQUEST_ID}}/` | CLIENT2_REQUEST_ID belongs to SITE2_ID (CLIENT2). | `404` | Returns 404 Not Found. |
| `TC-CLR-014` | Client Read-Only - Cannot Create Site | `POST /api/v1/sites/` | Valid CLIENT_TOKEN. | `403` | Returns 403 Forbidden. |
| `TC-CLR-015` | Client Read-Only - Cannot Respond to Emergency Alert as Admin | `POST /api/v1/emergency-alerts/{{ALERT_ID}}/respond/` | ALERT_ID belongs to CLIENT_ID's site. | `403` | Returns 403 Forbidden. |

---
## 11. Integration and End-to-End API Testing (15 Cases)

| Test Case ID | Test Name | Method & Endpoint | Preconditions | Expected Status | Expected Result |
|---|---|---|---|---|---|
| `TC-E2E-001` | E2E 01: Admin Creates Client Organization | `POST /api/v1/clients/` | Valid ADMIN_TOKEN. | `201` | Returns 201 Created and saves E2E_CLIENT_ID and E2E_CLIENT_TOKEN. |
| `TC-E2E-002` | E2E 02: Admin Creates Site for E2E Client | `POST /api/v1/sites/` | E2E_CLIENT_ID created. | `201` | Returns 201 Created and saves E2E_SITE_ID. |
| `TC-E2E-003` | E2E 03: Admin Creates Guard for E2E Flow | `POST /api/v1/guards/` | Valid ADMIN_TOKEN. | `201` | Returns 201 Created and saves E2E_GUARD_ID and E2E_GUARD_TOKEN. |
| `TC-E2E-004` | E2E 04: Admin Assigns Duty Schedule to E2E Guard | `POST /api/v1/schedules/` | E2E_CLIENT_ID, E2E_SITE_ID, E2E_GUARD_ID exist. | `201` | Returns 201 Created and saves E2E_SCHEDULE_ID. |
| `TC-E2E-005` | E2E 05: E2E Guard Views Assigned Duty | `GET /api/v1/schedules/` | E2E_GUARD_TOKEN and E2E_SCHEDULE_ID exist. | `200` | Returns 200 OK containing E2E_SCHEDULE_ID. |
| `TC-E2E-006` | E2E 06: E2E Guard Checks In Within Site Geofence | `POST /api/v1/attendance/check-in/` | E2E_GUARD_TOKEN and E2E_SCHEDULE_ID active. | `201` | Returns 201 Created and saves E2E_ATTENDANCE_ID. |
| `TC-E2E-007` | E2E 07: E2E Guard Submits Emergency Alert | `POST /api/v1/emergency-alerts/` | E2E_SCHEDULE_ID active. | `201` | Returns 201 Created and saves E2E_ALERT_ID. |
| `TC-E2E-008` | E2E 08: E2E Guard Submits Incident Report | `POST /api/v1/incidents/` | E2E_SCHEDULE_ID active. | `201` | Returns 201 Created and saves E2E_INCIDENT_ID. |
| `TC-E2E-009` | E2E 09: Admin Acknowledges E2E Emergency Alert | `POST /api/v1/emergency-alerts/{{E2E_ALERT_ID}}/respond/` | E2E_ALERT_ID exists. | `200` | Returns 200 OK and notifies E2E Guard. |
| `TC-E2E-010` | E2E 10: Admin Resolves E2E Incident Report | `POST /api/v1/incidents/{{E2E_INCIDENT_ID}}/respond/` | E2E_INCIDENT_ID exists. | `200` | Returns 200 OK and notifies E2E Guard. |
| `TC-E2E-011` | E2E 11: E2E Client Sees Emergency Alert & Admin Response | `GET /api/v1/emergency-alerts/{{E2E_ALERT_ID}}/` | E2E_CLIENT_TOKEN valid and E2E_ALERT_ID responded. | `200` | Returns 200 OK with status == 'ACKNOWLEDGED' and admin_response visible. |
| `TC-E2E-012` | E2E 12: E2E Guard Receives Both Persistent Notifications | `GET /api/v1/notifications/` | Admin responded to E2E_ALERT_ID and E2E_INCIDENT_ID. | `200` | Returns 200 OK with >= 2 notifications for E2E Guard. |
| `TC-E2E-013` | E2E 13: E2E Guard Checks Out Completing Shift | `POST /api/v1/attendance/check-out/` | E2E_ATTENDANCE_ID is open. | `200` | Returns 200 OK with calculated working_duration. |
| `TC-E2E-014` | E2E 14: Admin Deactivates E2E Guard | `POST /api/v1/guards/{{E2E_GUARD_ID}}/deactivate/` | E2E_GUARD_ID has completed attendance & alert records. | `200` | Returns 200 OK with is_active == false. |
| `TC-E2E-015` | E2E 15: Historical Attendance Preserved After Guard Deactivation | `GET /api/v1/attendance/{{E2E_ATTENDANCE_ID}}/` | E2E_GUARD_ID deactivated in TC-E2E-014. | `200` | Returns 200 OK with intact check-in, check-out, and working_duration. |

