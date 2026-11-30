# DATABASE SCHEMA — Security Agency Management System

**Version:** 1.0  
**Author:** Prasanna (Engine 1 — Data & Integrity)  
**Database:** PostgreSQL  
**ORM:** Django ORM with Django Migrations  
**Last Updated:** 2026-11-30

---

## Table of Contents

1. [Overview](#1-overview)
2. [Schema Conventions](#2-schema-conventions)
3. [Entity Definitions](#3-entity-definitions)
   - 3.1 [users (Custom User)](#31-users-custom-user)
   - 3.2 [clients](#32-clients)
   - 3.3 [guards](#33-guards)
   - 3.4 [sites](#34-sites)
   - 3.5 [duty_schedules](#35-duty_schedules)
   - 3.6 [attendance](#36-attendance)
   - 3.7 [emergency_alerts](#37-emergency_alerts)
   - 3.8 [incidents](#38-incidents)
   - 3.9 [requests](#39-requests)
   - 3.10 [notifications](#310-notifications)
4. [Enum / Choice Definitions](#4-enum--choice-definitions)
5. [Index Strategy](#5-index-strategy)
6. [Django Model Mapping Notes](#6-django-model-mapping-notes)

---

## 1. Overview

This document defines the complete PostgreSQL database schema for the Security Agency Management System. All tables, columns, data types, constraints and indexes are specified here. The backend team (Khaleel and RJ) must implement Django models and migrations that produce this exact schema.

**Key principles:**
- Single shared `User` model extended via `AbstractUser` (Django's auth framework).
- One-to-one profile tables (`clients`, `guards`) linked to the `User`.
- System-controlled attendance — no manual create/edit/delete via application APIs.
- Soft-delete (deactivation) for users, clients, guards and sites — historical records preserved.
- All timestamps stored in UTC; displayed in agreed local timezone by frontends.

---

## 2. Schema Conventions

| Convention | Rule |
|---|---|
| **Table names** | Lowercase, plural, snake_case. Django app label prefix recommended (e.g., `accounts_user`, `guards_guard`). |
| **Column names** | Lowercase, snake_case. |
| **Primary keys** | Auto-incrementing `BigAutoField` (`bigint`). Django default `id`. |
| **Foreign keys** | Named `<entity>_id` (e.g., `guard_id`, `site_id`). |
| **Timestamps** | `DateTimeField` → PostgreSQL `timestamp with time zone`. Always UTC. |
| **Boolean fields** | `BooleanField` → PostgreSQL `boolean`, default specified. |
| **String fields** | `CharField(max_length=N)` → `varchar(N)`. Use `TextField` only where unbounded text is needed. |
| **Decimal/Float** | `DecimalField(max_digits, decimal_places)` for coordinates. |
| **Status fields** | `CharField` with Django `choices` — enforced at model and serializer level. |
| **Soft delete** | `is_active` boolean field; never hard-delete accounts, guards, clients or sites. |
| **Indexes** | Explicit indexes on all foreign keys and frequently filtered/sorted columns. |

---

## 3. Entity Definitions

### 3.1 users (Custom User)

> **Django model:** `accounts.User` extending `AbstractUser`  
> **PostgreSQL table:** `accounts_user`

| Column | PostgreSQL Type | Nullable | Default | Constraints | Description |
|---|---|---|---|---|---|
| `id` | `bigint` (auto) | NO | auto | PK | Primary key |
| `username` | `varchar(150)` | NO | — | UNIQUE, NOT NULL | Login username |
| `email` | `varchar(254)` | NO | — | UNIQUE, NOT NULL | Email address |
| `password` | `varchar(128)` | NO | — | NOT NULL | Password hash (Django managed) |
| `first_name` | `varchar(150)` | YES | `''` | — | First name (Django built-in) |
| `last_name` | `varchar(150)` | YES | `''` | — | Last name (Django built-in) |
| `role` | `varchar(20)` | NO | — | NOT NULL, CHECK (role IN ('ADMIN','CLIENT','GUARD')) | User role |
| `is_active` | `boolean` | NO | `true` | NOT NULL | Account active status (soft delete) |
| `is_staff` | `boolean` | NO | `false` | NOT NULL | Django admin access |
| `is_superuser` | `boolean` | NO | `false` | NOT NULL | Django superuser flag |
| `date_joined` | `timestamptz` | NO | `now()` | NOT NULL | Account creation timestamp |
| `last_login` | `timestamptz` | YES | `NULL` | — | Last login timestamp |
| `created_at` | `timestamptz` | NO | `now()` | NOT NULL | Record creation timestamp |
| `updated_at` | `timestamptz` | NO | `now()` | NOT NULL, auto-update | Record update timestamp |

**Indexes:**
- `UNIQUE` on `username`
- `UNIQUE` on `email`
- `INDEX` on `role`
- `INDEX` on `is_active`

---

### 3.2 clients

> **Django model:** `clients.Client`  
> **PostgreSQL table:** `clients_client`

| Column | PostgreSQL Type | Nullable | Default | Constraints | Description |
|---|---|---|---|---|---|
| `id` | `bigint` (auto) | NO | auto | PK | Primary key |
| `user_id` | `bigint` | NO | — | FK → `accounts_user(id)`, UNIQUE, NOT NULL | One-to-one link to User |
| `company_name` | `varchar(255)` | NO | — | NOT NULL | Client company/organization name |
| `contact_person` | `varchar(255)` | YES | `NULL` | — | Primary contact person name |
| `contact_phone` | `varchar(20)` | YES | `NULL` | — | Contact phone number |
| `contact_email` | `varchar(254)` | YES | `NULL` | — | Contact email (may differ from user email) |
| `address` | `text` | YES | `NULL` | — | Client address |
| `is_active` | `boolean` | NO | `true` | NOT NULL | Client account status |
| `created_at` | `timestamptz` | NO | `now()` | NOT NULL | Record creation |
| `updated_at` | `timestamptz` | NO | `now()` | NOT NULL, auto-update | Record update |

**Indexes:**
- `UNIQUE` on `user_id` (enforces one-to-one)
- `INDEX` on `is_active`
- `INDEX` on `company_name`

**Referential integrity:**
- `user_id` → `accounts_user(id)` with `ON DELETE PROTECT` (never cascade-delete a user with client data)

---

### 3.3 guards

> **Django model:** `guards.Guard`  
> **PostgreSQL table:** `guards_guard`

| Column | PostgreSQL Type | Nullable | Default | Constraints | Description |
|---|---|---|---|---|---|
| `id` | `bigint` (auto) | NO | auto | PK | Primary key |
| `user_id` | `bigint` | NO | — | FK → `accounts_user(id)`, UNIQUE, NOT NULL | One-to-one link to User |
| `full_name` | `varchar(255)` | NO | — | NOT NULL | Guard full name |
| `phone_number` | `varchar(20)` | NO | — | NOT NULL | Guard phone number |
| `address` | `text` | YES | `NULL` | — | Guard residential address |
| `emergency_contact_name` | `varchar(255)` | YES | `NULL` | — | Emergency contact person |
| `emergency_contact_phone` | `varchar(20)` | YES | `NULL` | — | Emergency contact number |
| `date_of_birth` | `date` | YES | `NULL` | — | Date of birth |
| `is_active` | `boolean` | NO | `true` | NOT NULL | Guard account status |
| `created_at` | `timestamptz` | NO | `now()` | NOT NULL | Record creation |
| `updated_at` | `timestamptz` | NO | `now()` | NOT NULL, auto-update | Record update |

**Indexes:**
- `UNIQUE` on `user_id` (enforces one-to-one)
- `INDEX` on `is_active`
- `INDEX` on `full_name`

**Referential integrity:**
- `user_id` → `accounts_user(id)` with `ON DELETE PROTECT`

---

### 3.4 sites

> **Django model:** `sites.Site`  
> **PostgreSQL table:** `sites_site`

| Column | PostgreSQL Type | Nullable | Default | Constraints | Description |
|---|---|---|---|---|---|
| `id` | `bigint` (auto) | NO | auto | PK | Primary key |
| `client_id` | `bigint` | NO | — | FK → `clients_client(id)`, NOT NULL | Owning client |
| `site_name` | `varchar(255)` | NO | — | NOT NULL | Name of the site |
| `address` | `text` | NO | — | NOT NULL | Full site address |
| `latitude` | `decimal(10,7)` | NO | — | NOT NULL, CHECK (-90 ≤ latitude ≤ 90) | GPS latitude |
| `longitude` | `decimal(10,7)` | NO | — | NOT NULL, CHECK (-180 ≤ longitude ≤ 180) | GPS longitude |
| `geofence_radius` | `decimal(8,2)` | NO | `100.00` | NOT NULL, CHECK (geofence_radius > 0) | Geofence radius in meters |
| `is_active` | `boolean` | NO | `true` | NOT NULL | Site operational status |
| `created_at` | `timestamptz` | NO | `now()` | NOT NULL | Record creation |
| `updated_at` | `timestamptz` | NO | `now()` | NOT NULL, auto-update | Record update |

**Indexes:**
- `INDEX` on `client_id`
- `INDEX` on `is_active`
- Composite `INDEX` on (`client_id`, `is_active`)

**Constraints:**
- `CHECK (latitude >= -90 AND latitude <= 90)`
- `CHECK (longitude >= -180 AND longitude <= 180)`
- `CHECK (geofence_radius > 0)`

**Referential integrity:**
- `client_id` → `clients_client(id)` with `ON DELETE PROTECT`

---

### 3.5 duty_schedules

> **Django model:** `scheduling.DutySchedule`  
> **PostgreSQL table:** `scheduling_dutyschedule`

| Column | PostgreSQL Type | Nullable | Default | Constraints | Description |
|---|---|---|---|---|---|
| `id` | `bigint` (auto) | NO | auto | PK | Primary key |
| `guard_id` | `bigint` | NO | — | FK → `guards_guard(id)`, NOT NULL | Assigned guard |
| `client_id` | `bigint` | NO | — | FK → `clients_client(id)`, NOT NULL | Associated client |
| `site_id` | `bigint` | NO | — | FK → `sites_site(id)`, NOT NULL | Duty site |
| `duty_date` | `date` | NO | — | NOT NULL | Date of duty |
| `start_time` | `time` | NO | — | NOT NULL | Scheduled start time |
| `end_time` | `time` | NO | — | NOT NULL | Scheduled end time |
| `status` | `varchar(20)` | NO | `'SCHEDULED'` | NOT NULL, CHECK (status IN ('SCHEDULED','COMPLETED','CANCELLED')) | Schedule status |
| `created_at` | `timestamptz` | NO | `now()` | NOT NULL | Record creation |
| `updated_at` | `timestamptz` | NO | `now()` | NOT NULL, auto-update | Record update |

**Indexes:**
- `INDEX` on `guard_id`
- `INDEX` on `client_id`
- `INDEX` on `site_id`
- `INDEX` on `duty_date`
- `INDEX` on `status`
- Composite `INDEX` on (`guard_id`, `duty_date`)
- Composite `INDEX` on (`site_id`, `duty_date`)

**Constraints:**
- `CHECK (end_time > start_time)` — end must be after start
- `CHECK (status IN ('SCHEDULED', 'COMPLETED', 'CANCELLED'))`
- **Backend validation (application-level):** No overlapping duties for the same guard on the same date. Enforced via Django model `clean()` and serializer validation. The site must belong to the specified client.

**Referential integrity:**
- `guard_id` → `guards_guard(id)` with `ON DELETE PROTECT`
- `client_id` → `clients_client(id)` with `ON DELETE PROTECT`
- `site_id` → `sites_site(id)` with `ON DELETE PROTECT`

---

### 3.6 attendance

> **Django model:** `attendance.Attendance`  
> **PostgreSQL table:** `attendance_attendance`

| Column | PostgreSQL Type | Nullable | Default | Constraints | Description |
|---|---|---|---|---|---|
| `id` | `bigint` (auto) | NO | auto | PK | Primary key |
| `guard_id` | `bigint` | NO | — | FK → `guards_guard(id)`, NOT NULL | Attending guard |
| `schedule_id` | `bigint` | NO | — | FK → `scheduling_dutyschedule(id)`, UNIQUE, NOT NULL | Associated duty schedule |
| `check_in_time` | `timestamptz` | YES | `NULL` | Conditional NOT NULL (`PRESENT`/`LATE`) | Server-recorded check-in timestamp (NULL when `ABSENT`) |
| `check_out_time` | `timestamptz` | YES | `NULL` | — | Server-recorded check-out timestamp |
| `check_in_latitude` | `decimal(10,7)` | YES | `NULL` | Conditional NOT NULL (`PRESENT`/`LATE`), CHECK (-90 ≤ lat ≤ 90) | Check-in GPS latitude |
| `check_in_longitude` | `decimal(10,7)` | YES | `NULL` | Conditional NOT NULL (`PRESENT`/`LATE`), CHECK (-180 ≤ lon ≤ 180) | Check-in GPS longitude |
| `check_out_latitude` | `decimal(10,7)` | YES | `NULL` | CHECK (-90 ≤ lat ≤ 90) | Check-out GPS latitude |
| `check_out_longitude` | `decimal(10,7)` | YES | `NULL` | CHECK (-180 ≤ lon ≤ 180) | Check-out GPS longitude |
| `status` | `varchar(20)` | NO | `'PRESENT'` | NOT NULL, CHECK (status IN ('PRESENT','LATE','ABSENT')) | Attendance status |
| `working_duration` | `interval` | YES | `NULL` | — | Calculated duration (check_out - check_in) |
| `created_at` | `timestamptz` | NO | `now()` | NOT NULL | Record creation |

**Indexes:**
- `UNIQUE` on `schedule_id` (one attendance per duty — prevents duplicates)
- `INDEX` on `guard_id`
- `INDEX` on `status`
- Composite `INDEX` on (`guard_id`, `check_in_time`)

**Constraints:**
- `UNIQUE(schedule_id)` — prevents duplicate attendance for the same duty
- `CHECK (check_out_time IS NULL OR check_out_time > check_in_time)` (`chk_attendance_checkout_after_checkin`) — check-out must be after check-in
- `CHECK (status IN ('PRESENT', 'LATE', 'ABSENT'))` (`chk_attendance_status`)
- `chk_attendance_status_fields` — enforces NULL check-in/out/duration when `status = 'ABSENT'`, and NOT NULL `check_in_time`/`check_in_latitude`/`check_in_longitude` when `status IN ('PRESENT', 'LATE')`
- Coordinate bounds CHECKs: `chk_att_checkin_lat`, `chk_att_checkin_lon`, `chk_att_checkout_lat`, `chk_att_checkout_lon`
- Check-out coordinates are NULL until check-out occurs

**Referential integrity:**
- `guard_id` → `guards_guard(id)` with `ON DELETE PROTECT` (preserve history)
- `schedule_id` → `scheduling_dutyschedule(id)` with `ON DELETE PROTECT`

**Immutability notes:**
- No `updated_at` column — once created by check-in, only check-out fields and working duration may be set once.
- Application-level permissions must prohibit PUT/PATCH/DELETE on attendance records.
- See [DATA_INTEGRITY_RULES.md](DATA_INTEGRITY_RULES.md) for full immutability recommendations.

---

### 3.7 emergency_alerts

> **Django model:** `emergency.EmergencyAlert`  
> **PostgreSQL table:** `emergency_emergencyalert`

| Column | PostgreSQL Type | Nullable | Default | Constraints | Description |
|---|---|---|---|---|---|
| `id` | `bigint` (auto) | NO | auto | PK | Primary key |
| `guard_id` | `bigint` | NO | — | FK → `guards_guard(id)`, NOT NULL | Submitting guard |
| `site_id` | `bigint` | YES | `NULL` | FK → `sites_site(id)` | Associated site (if available) |
| `schedule_id` | `bigint` | YES | `NULL` | FK → `scheduling_dutyschedule(id)` | Associated schedule (if available) |
| `description` | `text` | YES | `NULL` | — | Alert description |
| `latitude` | `decimal(10,7)` | YES | `NULL` | — | Alert location latitude |
| `longitude` | `decimal(10,7)` | YES | `NULL` | — | Alert location longitude |
| `alert_timestamp` | `timestamptz` | NO | `now()` | NOT NULL | When alert was submitted |
| `status` | `varchar(20)` | NO | `'PENDING'` | NOT NULL, CHECK (status IN ('PENDING','ACKNOWLEDGED','RESOLVED')) | Alert status |
| `admin_response` | `text` | YES | `NULL` | — | Admin response text |
| `response_timestamp` | `timestamptz` | YES | `NULL` | — | When admin responded |
| `created_at` | `timestamptz` | NO | `now()` | NOT NULL | Record creation |
| `updated_at` | `timestamptz` | NO | `now()` | NOT NULL, auto-update | Record update |

**Indexes:**
- `INDEX` on `guard_id`
- `INDEX` on `site_id`
- `INDEX` on `status`
- `INDEX` on `alert_timestamp`

**Referential integrity:**
- `guard_id` → `guards_guard(id)` with `ON DELETE PROTECT`
- `site_id` → `sites_site(id)` with `ON DELETE SET NULL`
- `schedule_id` → `scheduling_dutyschedule(id)` with `ON DELETE SET NULL`

---

### 3.8 incidents

> **Django model:** `incidents.Incident`  
> **PostgreSQL table:** `incidents_incident`

| Column | PostgreSQL Type | Nullable | Default | Constraints | Description |
|---|---|---|---|---|---|
| `id` | `bigint` (auto) | NO | auto | PK | Primary key |
| `guard_id` | `bigint` | NO | — | FK → `guards_guard(id)`, NOT NULL | Reporting guard |
| `site_id` | `bigint` | YES | `NULL` | FK → `sites_site(id)` | Associated site |
| `schedule_id` | `bigint` | YES | `NULL` | FK → `scheduling_dutyschedule(id)` | Associated schedule |
| `title` | `varchar(255)` | NO | — | NOT NULL | Incident title |
| `description` | `text` | NO | — | NOT NULL | Incident description |
| `incident_timestamp` | `timestamptz` | NO | `now()` | NOT NULL | When incident occurred |
| `status` | `varchar(20)` | NO | `'SUBMITTED'` | NOT NULL, CHECK (status IN ('SUBMITTED','RESPONDED','RESOLVED')) | Incident status |
| `admin_response` | `text` | YES | `NULL` | — | Admin response text |
| `response_timestamp` | `timestamptz` | YES | `NULL` | — | When admin responded |
| `created_at` | `timestamptz` | NO | `now()` | NOT NULL | Record creation |
| `updated_at` | `timestamptz` | NO | `now()` | NOT NULL, auto-update | Record update |

**Indexes:**
- `INDEX` on `guard_id`
- `INDEX` on `site_id`
- `INDEX` on `status`
- `INDEX` on `incident_timestamp`

**Referential integrity:**
- `guard_id` → `guards_guard(id)` with `ON DELETE PROTECT`
- `site_id` → `sites_site(id)` with `ON DELETE SET NULL`
- `schedule_id` → `scheduling_dutyschedule(id)` with `ON DELETE SET NULL`

---

### 3.9 requests

> **Django model:** `requests.Request`  
> **PostgreSQL table:** `requests_request`

| Column | PostgreSQL Type | Nullable | Default | Constraints | Description |
|---|---|---|---|---|---|
| `id` | `bigint` (auto) | NO | auto | PK | Primary key |
| `guard_id` | `bigint` | NO | — | FK → `guards_guard(id)`, NOT NULL | Submitting guard |
| `site_id` | `bigint` | YES | `NULL` | FK → `sites_site(id)` | Associated site |
| `schedule_id` | `bigint` | YES | `NULL` | FK → `scheduling_dutyschedule(id)` | Associated schedule |
| `title` | `varchar(255)` | NO | — | NOT NULL | Request title |
| `description` | `text` | NO | — | NOT NULL | Request description |
| `request_timestamp` | `timestamptz` | NO | `now()` | NOT NULL | When request was submitted |
| `status` | `varchar(20)` | NO | `'SUBMITTED'` | NOT NULL, CHECK (status IN ('SUBMITTED','RESPONDED','RESOLVED')) | Request status |
| `admin_response` | `text` | YES | `NULL` | — | Admin response text |
| `response_timestamp` | `timestamptz` | YES | `NULL` | — | When admin responded |
| `created_at` | `timestamptz` | NO | `now()` | NOT NULL | Record creation |
| `updated_at` | `timestamptz` | NO | `now()` | NOT NULL, auto-update | Record update |

**Indexes:**
- `INDEX` on `guard_id`
- `INDEX` on `site_id`
- `INDEX` on `status`
- `INDEX` on `request_timestamp`

**Referential integrity:**
- `guard_id` → `guards_guard(id)` with `ON DELETE PROTECT`
- `site_id` → `sites_site(id)` with `ON DELETE SET NULL`
- `schedule_id` → `scheduling_dutyschedule(id)` with `ON DELETE SET NULL`

---

### 3.10 notifications

> **Django model:** `notifications.Notification`  
> **PostgreSQL table:** `notifications_notification`

| Column | PostgreSQL Type | Nullable | Default | Constraints | Description |
|---|---|---|---|---|---|
| `id` | `bigint` (auto) | NO | auto | PK | Primary key |
| `recipient_id` | `bigint` | NO | — | FK → `accounts_user(id)`, NOT NULL | Notification recipient |
| `title` | `varchar(255)` | NO | — | NOT NULL | Notification title |
| `message` | `text` | NO | — | NOT NULL | Notification message body |
| `notification_type` | `varchar(30)` | NO | — | NOT NULL, CHECK (type IN ('EMERGENCY_ALERT','INCIDENT','REQUEST','SCHEDULE','GENERAL')) | Notification category |
| `related_object_type` | `varchar(50)` | YES | `NULL` | — | Content type of related record (e.g., 'emergency_alert') |
| `related_object_id` | `bigint` | YES | `NULL` | — | ID of the related record |
| `is_read` | `boolean` | NO | `false` | NOT NULL | Read/unread status |
| `created_at` | `timestamptz` | NO | `now()` | NOT NULL | Record creation |

**Indexes:**
- `INDEX` on `recipient_id`
- `INDEX` on `is_read`
- `INDEX` on `notification_type`
- Composite `INDEX` on (`recipient_id`, `is_read`)
- Composite `INDEX` on (`recipient_id`, `created_at` DESC)

**Referential integrity:**
- `recipient_id` → `accounts_user(id)` with `ON DELETE CASCADE`

**Notes:**
- Uses generic relation pattern (`related_object_type` + `related_object_id`) instead of separate FKs for each entity. Django's `ContentType` framework can be used. Alternatively, the backend team may implement this with a simple string type and integer ID, validated at the application level.

---

## 4. Enum / Choice Definitions

These are implemented as Django `CharField` with `choices`, not as separate database tables.

| Enum Name | Values | Used In |
|---|---|---|
| `UserRole` | `ADMIN`, `CLIENT`, `GUARD` | `accounts_user.role` |
| `ScheduleStatus` | `SCHEDULED`, `COMPLETED`, `CANCELLED` | `scheduling_dutyschedule.status` |
| `AttendanceStatus` | `PRESENT`, `LATE`, `ABSENT` | `attendance_attendance.status` |
| `EmergencyAlertStatus` | `PENDING`, `ACKNOWLEDGED`, `RESOLVED` | `emergency_emergencyalert.status` |
| `IncidentStatus` | `SUBMITTED`, `RESPONDED`, `RESOLVED` | `incidents_incident.status` |
| `RequestStatus` | `SUBMITTED`, `RESPONDED`, `RESOLVED` | `requests_request.status` |
| `NotificationType` | `EMERGENCY_ALERT`, `INCIDENT`, `REQUEST`, `SCHEDULE`, `GENERAL` | `notifications_notification.notification_type` |

---

## 5. Index Strategy

### Primary access patterns and their indexes

| Query Pattern | Table | Index |
|---|---|---|
| Login by username | `accounts_user` | UNIQUE on `username` |
| Login by email | `accounts_user` | UNIQUE on `email` |
| Filter users by role | `accounts_user` | INDEX on `role` |
| Get client profile by user | `clients_client` | UNIQUE on `user_id` |
| Get guard profile by user | `guards_guard` | UNIQUE on `user_id` |
| List sites for a client | `sites_site` | INDEX on `client_id` |
| List active sites | `sites_site` | INDEX on (`client_id`, `is_active`) |
| Guard duties by date | `scheduling_dutyschedule` | INDEX on (`guard_id`, `duty_date`) |
| Site duties by date | `scheduling_dutyschedule` | INDEX on (`site_id`, `duty_date`) |
| Attendance by guard | `attendance_attendance` | INDEX on `guard_id` |
| Attendance by schedule | `attendance_attendance` | UNIQUE on `schedule_id` |
| Alerts by guard | `emergency_emergencyalert` | INDEX on `guard_id` |
| Alerts by site | `emergency_emergencyalert` | INDEX on `site_id` |
| Incidents by site | `incidents_incident` | INDEX on `site_id` |
| User notifications (unread first) | `notifications_notification` | INDEX on (`recipient_id`, `is_read`) |
| User notifications (newest first) | `notifications_notification` | INDEX on (`recipient_id`, `created_at` DESC) |

---

## 6. Django Model Mapping Notes

### For Khaleel (accounts, clients, guards, sites, scheduling):

1. **Custom User model:** Use `AbstractUser` in `accounts` app. Set `AUTH_USER_MODEL = 'accounts.User'` in settings before the first migration.
2. **Client and Guard:** Use `OneToOneField(User, on_delete=models.PROTECT)`.
3. **Site:** Use `ForeignKey(Client, on_delete=models.PROTECT)`.
4. **DutySchedule:** Three FKs — `guard`, `client`, `site` — all with `on_delete=models.PROTECT`. Add `clean()` validation for overlap and site-client consistency.
5. **Auto timestamps:** Use `auto_now_add=True` for `created_at` and `auto_now=True` for `updated_at`.
6. **Status fields:** Use `CharField(max_length=20, choices=...)` with appropriate defaults.

### For RJ (attendance, emergency, incidents, requests, notifications):

1. **Attendance:** `OneToOneField(DutySchedule, on_delete=models.PROTECT)` enforces one-attendance-per-duty at the database level. No `updated_at` — the record lifecycle is check-in → check-out only.
2. **working_duration:** Use `DurationField()` → PostgreSQL `interval`. Calculated by backend on check-out.
3. **Emergency/Incident/Request:** Use `ForeignKey(Guard, on_delete=models.PROTECT)` and `ForeignKey(Site, on_delete=models.SET_NULL, null=True)`.
4. **Notification:** Use `ForeignKey(User, on_delete=models.CASCADE)` for recipient. Generic relation or manual `related_object_type` + `related_object_id` for linking to alerts/incidents/requests.

---

*END OF DATABASE_SCHEMA.md*
