# DATABASE DESIGN — Security Agency Management System

**Version:** 1.0  
**Author:** Prasanna (Engine 1 — Data & Integrity)  
**Last Updated:** 2026-11-30

---

## Table of Contents

1. [Design Overview](#1-design-overview)
2. [Design Goals and Principles](#2-design-goals-and-principles)
3. [Normalization Analysis](#3-normalization-analysis)
4. [Entity Summary](#4-entity-summary)
5. [Architecture Decisions and Rationale](#5-architecture-decisions-and-rationale)
6. [Data Flow Diagrams](#6-data-flow-diagrams)
7. [Security Considerations](#7-security-considerations)
8. [Performance Considerations](#8-performance-considerations)
9. [Environment Configuration](#9-environment-configuration)
10. [Assumptions and Coordination Notes](#10-assumptions-and-coordination-notes)
11. [Document Cross-References](#11-document-cross-references)

---

## 1. Design Overview

The Security Agency Management System database is a relational schema designed for PostgreSQL, managed through Django ORM and migrations. It supports three user roles (Admin, Client, Guard) across a multi-site security guard management domain.

### System scope

```
┌─────────────────────────────────────────────────────────────────┐
│                   SECURITY AGENCY MANAGEMENT SYSTEM              │
│                                                                   │
│  ┌──────────┐    ┌──────────────┐    ┌────────────────────────┐  │
│  │  Admin    │    │  Client(s)   │    │  Guard(s)              │  │
│  │  (Web)    │    │  (Web)       │    │  (Mobile - React Native)│ │
│  └────┬─────┘    └──────┬───────┘    └───────────┬────────────┘  │
│       │                 │                        │                │
│       └─────────────────┼────────────────────────┘                │
│                         │                                         │
│                 ┌───────▼────────┐                                │
│                 │  Django REST   │                                │
│                 │  Framework     │                                │
│                 │  (Backend API) │                                │
│                 └───────┬────────┘                                │
│                         │                                         │
│                 ┌───────▼────────┐                                │
│                 │  PostgreSQL    │                                │
│                 │  Database      │                                │
│                 └────────────────┘                                │
└─────────────────────────────────────────────────────────────────┘
```

### Entity count

| Category | Tables | Description |
|---|---|---|
| Identity & Access | 3 | `accounts_user`, `clients_client`, `guards_guard` |
| Location | 1 | `sites_site` |
| Scheduling | 1 | `scheduling_dutyschedule` |
| Operations | 4 | `attendance`, `emergency_alerts`, `incidents`, `requests` |
| Communication | 1 | `notifications_notification` |
| **Total** | **10** | — |

---

## 2. Design Goals and Principles

| # | Goal | How Achieved |
|---|---|---|
| 1 | **Single source of truth** | Django ORM models and migrations; no duplicate schemas |
| 2 | **Referential integrity** | Foreign keys with PROTECT/SET NULL; no orphaned records |
| 3 | **Data preservation** | Soft-delete for accounts/sites; no cascade deletion of history |
| 4 | **Attendance immutability** | UNIQUE constraint, CHECK constraints, recommended triggers |
| 5 | **Role-based data isolation** | Schema supports filtering by client→site chain and guard ownership |
| 6 | **Normalization** | 3NF with one deliberate denormalization (client_id on schedule) |
| 7 | **Extensibility** | Generic notification pattern; configurable geofence; modular Django apps |
| 8 | **Performance** | Strategic indexes on FKs, filters and sort columns |
| 9 | **Security** | No plaintext credentials; server-authoritative timestamps; defense-in-depth |

---

## 3. Normalization Analysis

### Third Normal Form (3NF) compliance

All tables satisfy 3NF:
- **1NF:** All columns contain atomic values; no repeating groups.
- **2NF:** No partial dependencies — all non-key attributes depend on the entire primary key (single-column PKs).
- **3NF:** No transitive dependencies — non-key attributes do not depend on other non-key attributes.

### Deliberate denormalization

| Table | Column | Why Denormalized | Trade-off |
|---|---|---|---|
| `scheduling_dutyschedule` | `client_id` | The client can be derived from `site_id → site.client_id`, but storing `client_id` directly on the schedule avoids a JOIN for every schedule query that filters by client. | Minimal storage overhead; requires application validation to keep `client_id` consistent with `site.client_id`. |

This is the **only** denormalization in the schema. All other relationships are strictly normalized.

---

## 4. Entity Summary

### Logical entity groups

```
                    ┌─────────────┐
                    │    USER     │
                    │  (accounts) │
                    └──────┬──────┘
                    ┌──────┴──────┐
              ┌─────▼─────┐ ┌────▼─────┐
              │  CLIENT   │ │  GUARD   │
              └─────┬─────┘ └────┬─────┘
                    │            │
              ┌─────▼─────┐     │
              │   SITE    │     │
              └─────┬─────┘     │
                    │            │
              ┌─────▼────────────▼────┐
              │    DUTY SCHEDULE      │
              └─────┬────────────┬────┘
                    │            │
              ┌─────▼─────┐     │
              │ ATTENDANCE │     │
              └───────────┘     │
                                │
         ┌──────────────────────┼──────────────────┐
         │                      │                    │
   ┌─────▼──────┐    ┌────────▼────────┐    ┌─────▼──────┐
   │ EMERGENCY  │    │   INCIDENT      │    │  REQUEST   │
   │   ALERT    │    │                 │    │            │
   └────────────┘    └─────────────────┘    └────────────┘

                    ┌────────────────┐
                    │  NOTIFICATION  │
                    │  (any user)    │
                    └────────────────┘
```

### Entity attribute counts

| Entity | Required Columns | Optional Columns | Total |
|---|---|---|---|
| User | 12 | 2 | 14 |
| Client | 5 | 5 | 10 |
| Guard | 6 | 4 | 10 |
| Site | 8 | 0 | 8 |
| Duty Schedule | 10 | 0 | 10 |
| Attendance | 8 | 5 | 13 |
| Emergency Alert | 5 | 7 | 12 |
| Incident | 7 | 5 | 12 |
| Request | 7 | 5 | 12 |
| Notification | 6 | 2 | 8 |

---

## 5. Architecture Decisions and Rationale

### ADR-1: Custom User model with role field

**Decision:** Extend Django `AbstractUser` with a `role` field (`ADMIN`/`CLIENT`/`GUARD`) and separate profile tables (`Client`, `Guard`) linked via `OneToOneField`.

**Rationale:**
- Single authentication system (JWT via Simple JWT) for all roles.
- Role field enables quick permission checks without JOINs.
- Profile tables store role-specific attributes without cluttering the User table.
- Follows Django best practice: define a custom User model before the first migration.

**Alternatives considered:**
- Group-based roles (Django groups): Overly complex for three fixed roles.
- Separate User tables per role: Violates single auth requirement.

---

### ADR-2: OneToOneField for Client and Guard profiles

**Decision:** Use `OneToOneField(User, on_delete=PROTECT)` with `UNIQUE` constraint.

**Rationale:**
- Enforces one-to-one at database level.
- `PROTECT` prevents accidental user deletion.
- Clean separation of concerns between authentication (User) and domain data (Client/Guard).

---

### ADR-3: Soft delete via is_active flag

**Decision:** Deactivate entities by setting `is_active = false`. Never hard-delete Users, Clients, Guards or Sites.

**Rationale:**
- Preserves attendance, alert, incident and request history.
- `ON DELETE PROTECT` prevents accidental cascading.
- Business continuity: deactivated records can be reactivated if needed.

---

### ADR-4: UNIQUE schedule_id on attendance for duplicate prevention

**Decision:** Use `OneToOneField(DutySchedule)` / `UNIQUE(schedule_id)` on the attendance table.

**Rationale:**
- Database-level guarantee: exactly one attendance record per duty schedule.
- Prevents race conditions where two simultaneous check-in requests create duplicates.
- Simpler and more reliable than application-only validation.

---

### ADR-5: Combined Emergency Alert (no separate Panic/SOS)

**Decision:** One `emergency_emergencyalert` table with a single status workflow (`PENDING → ACKNOWLEDGED → RESOLVED`).

**Rationale:**
- Common project brief explicitly mandates merging Panic and SOS into one feature.
- Reduces schema complexity and UI/API surface area.
- Description field allows the guard to specify the nature of the emergency.

---

### ADR-6: Generic relation for notifications

**Decision:** Use `related_object_type` (string) + `related_object_id` (bigint) for linking notifications to their source records.

**Rationale:**
- Notifications can reference emergency alerts, incidents, requests or schedules.
- Separate FK columns for each would be sparse and wasteful.
- Django's `ContentType` framework provides built-in support for this pattern.
- Alternative: simple string enum (`related_object_type`) validated at application level.

---

### ADR-7: DurationField for working_duration

**Decision:** Store `working_duration` as PostgreSQL `interval` via Django `DurationField`.

**Rationale:**
- Native database type for time durations.
- Calculated once on check-out (`check_out_time - check_in_time`), stored for efficient queries.
- Avoids recalculating duration on every read.

---

### ADR-8: Configurable geofence radius per site

**Decision:** `geofence_radius` is a column on the `sites_site` table with a default of 100 meters.

**Rationale:**
- Different sites may have different physical footprints.
- Common brief explicitly says: "do not hardcode one global radius."
- Backend calculates distance using the Haversine formula and compares against the site-specific radius.

---

## 6. Data Flow Diagrams

### 6.1 Guard check-in flow

```
Guard (Mobile App)
    │
    ├── 1. Authenticate (JWT)
    │
    ├── 2. Request check-in
    │       ├── guard_id
    │       ├── device_latitude
    │       └── device_longitude
    │
    ▼
Backend (Django)
    │
    ├── 3. Validate:
    │       ├── Guard is active
    │       ├── Valid non-cancelled duty for today
    │       ├── No existing attendance for this duty (UNIQUE check)
    │       └── GPS within site geofence (Haversine)
    │
    ├── 4. Calculate status:
    │       ├── PRESENT (within grace period)
    │       └── LATE (beyond grace period)
    │
    ├── 5. Create attendance record:
    │       ├── check_in_time = server timestamp (UTC)
    │       ├── check_in_latitude, check_in_longitude
    │       ├── status = PRESENT or LATE
    │       └── check_out_time = NULL
    │
    ▼
PostgreSQL
    └── 6. INSERT into attendance_attendance
            (UNIQUE on schedule_id prevents duplicates)
```

### 6.2 Admin response flow

```
Admin (Web App)
    │
    ├── 1. View alert/incident/request
    │
    ├── 2. Submit response
    │       ├── admin_response text
    │       └── new status
    │
    ▼
Backend (Django)
    │
    ├── 3. Update record (atomic transaction):
    │       ├── Set admin_response
    │       ├── Set response_timestamp
    │       └── Set status
    │
    ├── 4. Create notification (same transaction):
    │       ├── recipient = submitting guard's user
    │       ├── notification_type = relevant type
    │       └── related_object = alert/incident/request
    │
    ▼
PostgreSQL
    └── 5. UPDATE + INSERT in one transaction
```

---

## 7. Security Considerations

| Concern | Mitigation |
|---|---|
| **SQL Injection** | Django ORM parameterizes all queries by default |
| **Password storage** | Django's password hashing (PBKDF2/Argon2); never stored in plaintext |
| **Authentication** | JWT via Simple JWT; tokens not stored in database |
| **Authorization** | Role-based permissions checked at API level; Client data isolation via queryset filtering |
| **Data leakage** | Client can only access own sites' data; Guard can only access own records |
| **Timestamp manipulation** | Server-authoritative timestamps; device timestamps ignored |
| **Attendance tampering** | UNIQUE constraint + recommended PostgreSQL triggers + DRF permission restrictions |
| **Secret management** | Database credentials in environment variables; `.env` never committed |
| **Credential exposure** | `.env.example` with placeholder values committed; real `.env` in `.gitignore` |

---

## 8. Performance Considerations

### 8.1 Index strategy

See [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md) § 5 for the complete index catalog.

**Key performance indexes:**

| Access Pattern | Index | Expected Impact |
|---|---|---|
| Login | UNIQUE on `username`, `email` | O(log n) lookup |
| Client's sites listing | INDEX on `sites_site(client_id)` | Avoids full scan |
| Guard's duties by date | Composite INDEX on `(guard_id, duty_date)` | Range scan on date |
| Unread notifications | Composite INDEX on `(recipient_id, is_read)` | Partial scan |
| Attendance by guard | INDEX on `attendance(guard_id)` | Filter acceleration |

### 8.2 Query optimization notes

- Use `select_related()` and `prefetch_related()` for reducing N+1 queries when loading related entities.
- Paginate large lists (duty schedules, attendance history, notifications).
- For the absent-marking scheduled process, batch query unattended schedules past the grace window.

### 8.3 Estimated data volumes (small deployment)

| Entity | Expected Records (1 year) | Growth Rate |
|---|---|---|
| Users | 50–200 | Low |
| Clients | 10–50 | Low |
| Guards | 20–100 | Low |
| Sites | 20–100 | Low |
| Duty Schedules | 7,000–36,500 | ~100/day |
| Attendance | 7,000–36,500 | ~100/day |
| Emergency Alerts | 50–500 | Variable |
| Incidents | 100–1,000 | Variable |
| Requests | 100–1,000 | Variable |
| Notifications | 500–5,000 | Variable |

At these volumes, PostgreSQL handles all queries efficiently with the defined indexes. No partitioning or sharding is needed for a mini-project.

---

## 9. Environment Configuration

### 9.1 Required environment variables

```bash
# .env.example — commit this file (not .env)

# PostgreSQL Database
DB_NAME=security_agency_db
DB_USER=postgres
DB_PASSWORD=your_password_here
DB_HOST=localhost
DB_PORT=5432

# Django
SECRET_KEY=your-django-secret-key-here
DEBUG=True
ALLOWED_HOSTS=localhost,127.0.0.1

# Attendance
ATTENDANCE_GRACE_PERIOD_MINUTES=15

# Timezone
USE_TZ=True
TIME_ZONE=UTC
```

### 9.2 Django settings for database

```python
# config/settings.py — database section
DATABASES = {
    'default': {
        'ENGINE': 'django.db.backends.postgresql',
        'NAME': os.environ.get('DB_NAME', 'security_agency_db'),
        'USER': os.environ.get('DB_USER', 'postgres'),
        'PASSWORD': os.environ.get('DB_PASSWORD', ''),
        'HOST': os.environ.get('DB_HOST', 'localhost'),
        'PORT': os.environ.get('DB_PORT', '5432'),
    }
}

# CRITICAL: Set this BEFORE the first migration
AUTH_USER_MODEL = 'accounts.User'

# Default auto field
DEFAULT_AUTO_FIELD = 'django.db.models.BigAutoField'
```

---

## 10. Assumptions and Coordination Notes

### 10.1 Assumptions made

| # | Assumption | Impact |
|---|---|---|
| 1 | Only three roles (Admin, Client, Guard) will ever exist. No Supervisor. | Role field uses `CharField` with CHECK constraint, not a separate Role table. |
| 2 | A guard works at one site at a time (via non-overlapping schedules). | No many-to-many table needed; schedules handle assignment. |
| 3 | Attendance status is one of PRESENT, LATE, ABSENT. | No other statuses (e.g., HALF_DAY) unless approved. |
| 4 | Emergency Alert replaces both Panic and SOS. | Single table, single API, single UI button. |
| 5 | Notifications are persistent (database-stored), not transient. | Notifications table with `is_read` flag. |
| 6 | Grace period default is 15 minutes but configurable. | Stored as environment variable, not hardcoded. |
| 7 | GPS coordinates use decimal degrees (WGS84). | Standard GPS format; Haversine formula for distance. |
| 8 | Working duration is calculated on check-out, not in real-time. | Stored as PostgreSQL `interval`; computed once. |
| 9 | Admin responses are single text responses, not conversation threads. | One `admin_response` field per alert/incident/request. If threads are needed later, a separate response table can be added. |
| 10 | The `requests` Django app may conflict with Python's `requests` library. | Backend team should use an app label that avoids this conflict (e.g., `guard_requests` or use the app under a namespace). |

### 10.2 Coordination items for Khaleel

- [ ] Confirm `AUTH_USER_MODEL = 'accounts.User'` is set before the first migration.
- [ ] Confirm `OneToOneField` with `on_delete=PROTECT` for Client and Guard profiles.
- [ ] Confirm that Site belongs to Client via `ForeignKey(Client, on_delete=PROTECT)`.
- [ ] Confirm DutySchedule has three FKs: `guard_id`, `client_id`, `site_id` — all PROTECT.
- [ ] Confirm `clean()` method on DutySchedule validates overlap and site-client consistency.
- [ ] Confirm `BigAutoField` as default PK (`DEFAULT_AUTO_FIELD = 'django.db.models.BigAutoField'`).

### 10.3 Coordination items for RJ

- [ ] Confirm `OneToOneField(DutySchedule, on_delete=PROTECT)` on Attendance for duplicate prevention.
- [ ] Confirm no `updated_at` on Attendance — only check-in creates and check-out completes.
- [ ] Confirm `DurationField()` for `working_duration`.
- [ ] Confirm Emergency Alert uses statuses `PENDING`, `ACKNOWLEDGED`, `RESOLVED`.
- [ ] Confirm Incident and Request use statuses `SUBMITTED`, `RESPONDED`, `RESOLVED`.
- [ ] Discuss whether to use Django `ContentType` or manual `related_object_type` + `related_object_id` for Notification generic relations.
- [ ] Discuss whether to implement the recommended PostgreSQL triggers via `migrations.RunSQL()`.

---

## 11. Document Cross-References

| Document | Location | Contents |
|---|---|---|
| DATABASE_SCHEMA.md | `database/documentation/DATABASE_SCHEMA.md` | Complete table definitions, columns, types, constraints, indexes |
| DATABASE_RELATIONSHIPS.md | `database/documentation/DATABASE_RELATIONSHIPS.md` | All FK relationships, cardinality, referential actions, scoping rules |
| DATA_INTEGRITY_RULES.md | `database/documentation/DATA_INTEGRITY_RULES.md` | Constraints, attendance protection, triggers, concurrency, validation rules |
| ER_DIAGRAM.png | `database/er-diagram/ER_DIAGRAM.png` | Visual entity-relationship diagram |
| DATABASE_DESIGN.md | `database/documentation/DATABASE_DESIGN.md` | This document — overview, architecture decisions, rationale |
| API_CONTRACT.md | `docs/API_CONTRACT.md` | API endpoints and contracts (maintained jointly) |
| PROJECT_REQUIREMENTS.md | `docs/PROJECT_REQUIREMENTS.md` | Full project requirements |

---

*END OF DATABASE_DESIGN.md*
