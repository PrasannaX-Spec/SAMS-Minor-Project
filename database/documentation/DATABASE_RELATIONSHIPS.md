# DATABASE RELATIONSHIPS — Security Agency Management System

**Version:** 1.0  
**Author:** Prasanna (Engine 1 — Data & Integrity)  
**Last Updated:** 2026-11-30

---

## Table of Contents

1. [Relationship Summary Matrix](#1-relationship-summary-matrix)
2. [Detailed Relationship Definitions](#2-detailed-relationship-definitions)
3. [Referential Action Summary](#3-referential-action-summary)
4. [Data Access Scoping Rules](#4-data-access-scoping-rules)
5. [Entity-Relationship Notation Guide](#5-entity-relationship-notation-guide)

---

## 1. Relationship Summary Matrix

| Parent Entity | Child Entity | Relationship | FK Column (Child) | Cardinality | On Delete |
|---|---|---|---|---|---|
| `accounts_user` | `clients_client` | User ↔ Client profile | `user_id` | **1 : 1** | PROTECT |
| `accounts_user` | `guards_guard` | User ↔ Guard profile | `user_id` | **1 : 1** | PROTECT |
| `accounts_user` | `notifications_notification` | User → Notifications | `recipient_id` | **1 : N** | CASCADE |
| `clients_client` | `sites_site` | Client → Sites | `client_id` | **1 : N** | PROTECT |
| `guards_guard` | `scheduling_dutyschedule` | Guard → Duty Schedules | `guard_id` | **1 : N** | PROTECT |
| `clients_client` | `scheduling_dutyschedule` | Client → Duty Schedules | `client_id` | **1 : N** | PROTECT |
| `sites_site` | `scheduling_dutyschedule` | Site → Duty Schedules | `site_id` | **1 : N** | PROTECT |
| `guards_guard` | `attendance_attendance` | Guard → Attendance | `guard_id` | **1 : N** | PROTECT |
| `scheduling_dutyschedule` | `attendance_attendance` | Schedule ↔ Attendance | `schedule_id` | **1 : 1** | PROTECT |
| `guards_guard` | `emergency_emergencyalert` | Guard → Emergency Alerts | `guard_id` | **1 : N** | PROTECT |
| `sites_site` | `emergency_emergencyalert` | Site → Emergency Alerts | `site_id` | **1 : N** | SET NULL |
| `scheduling_dutyschedule` | `emergency_emergencyalert` | Schedule → Emergency Alerts | `schedule_id` | **1 : N** | SET NULL |
| `guards_guard` | `incidents_incident` | Guard → Incidents | `guard_id` | **1 : N** | PROTECT |
| `sites_site` | `incidents_incident` | Site → Incidents | `site_id` | **1 : N** | SET NULL |
| `scheduling_dutyschedule` | `incidents_incident` | Schedule → Incidents | `schedule_id` | **1 : N** | SET NULL |
| `guards_guard` | `requests_request` | Guard → Requests | `guard_id` | **1 : N** | PROTECT |
| `sites_site` | `requests_request` | Site → Requests | `site_id` | **1 : N** | SET NULL |
| `scheduling_dutyschedule` | `requests_request` | Schedule → Requests | `schedule_id` | **1 : N** | SET NULL |

---

## 2. Detailed Relationship Definitions

### 2.1 User ↔ Client (One-to-One)

```
accounts_user (1) ←——————→ (1) clients_client
                   user_id (UNIQUE FK)
```

- Every Client has exactly one User account with `role = 'CLIENT'`.
- The `user_id` column in `clients_client` is a `UNIQUE` foreign key, enforcing the one-to-one constraint at the database level.
- **On Delete:** `PROTECT` — a User with an associated Client profile cannot be deleted. Deactivate via `is_active = false` instead.

### 2.2 User ↔ Guard (One-to-One)

```
accounts_user (1) ←——————→ (1) guards_guard
                   user_id (UNIQUE FK)
```

- Every Guard has exactly one User account with `role = 'GUARD'`.
- Same pattern as Client — `UNIQUE` FK on `user_id`.
- **On Delete:** `PROTECT` — historical data preservation.

### 2.3 Client → Sites (One-to-Many)

```
clients_client (1) ——————→ (N) sites_site
                    client_id (FK)
```

- One Client can have one or more Sites.
- Each Site belongs to exactly one Client.
- **On Delete:** `PROTECT` — cannot delete a Client that has Sites. Deactivate instead.
- **Business rule:** A Client can only view data associated with their own Sites. This scoping is enforced by filtering on `client_id` through the relationship chain.

### 2.4 Guard → Duty Schedules (One-to-Many)

```
guards_guard (1) ——————→ (N) scheduling_dutyschedule
                  guard_id (FK)
```

- One Guard can have multiple Duty Schedules across different dates and sites.
- **Constraint:** Duty schedules for the same guard must not have overlapping time ranges on the same date (enforced at application level via Django model validation).
- **On Delete:** `PROTECT` — a Guard with schedules cannot be deleted.

### 2.5 Client → Duty Schedules (One-to-Many)

```
clients_client (1) ——————→ (N) scheduling_dutyschedule
                    client_id (FK)
```

- Duty schedules reference the Client for denormalized access and faster queries.
- **Business rule:** The `site_id` in the schedule must reference a Site that belongs to the same `client_id`.

### 2.6 Site → Duty Schedules (One-to-Many)

```
sites_site (1) ——————→ (N) scheduling_dutyschedule
                site_id (FK)
```

- One Site can have multiple Duty Schedules (different guards, different dates).
- **On Delete:** `PROTECT` — a Site with schedules cannot be deleted.

### 2.7 Guard → Attendance (One-to-Many)

```
guards_guard (1) ——————→ (N) attendance_attendance
                  guard_id (FK)
```

- One Guard accumulates multiple Attendance records over time.
- **On Delete:** `PROTECT` — attendance history must be preserved.

### 2.8 Duty Schedule ↔ Attendance (One-to-One)

```
scheduling_dutyschedule (1) ←——————→ (1) attendance_attendance
                             schedule_id (UNIQUE FK)
```

- Each Duty Schedule can have at most one Attendance record.
- The `UNIQUE` constraint on `schedule_id` prevents duplicate attendance for the same duty.
- **On Delete:** `PROTECT` — cannot delete a schedule that has an attendance record.

### 2.9 Guard → Emergency Alerts (One-to-Many)

```
guards_guard (1) ——————→ (N) emergency_emergencyalert
                  guard_id (FK)
```

- One Guard can submit multiple Emergency Alerts over time.
- **On Delete:** `PROTECT` — alert history preserved.

### 2.10 Site → Emergency Alerts (One-to-Many, Optional)

```
sites_site (1) ——————→ (N) emergency_emergencyalert
                site_id (FK, NULLABLE)
```

- An Emergency Alert is associated with a Site when the guard is on duty.
- Site is nullable because an alert might be submitted without a confirmed site context.
- **On Delete:** `SET NULL` — if a site record is somehow removed, the alert retains its data with a null site reference.

### 2.11 Guard → Incidents (One-to-Many)

```
guards_guard (1) ——————→ (N) incidents_incident
                  guard_id (FK)
```

- Same pattern as Emergency Alerts.
- **On Delete:** `PROTECT`.

### 2.12 Guard → Requests (One-to-Many)

```
guards_guard (1) ——————→ (N) requests_request
                  guard_id (FK)
```

- Same pattern as Emergency Alerts and Incidents.
- **On Delete:** `PROTECT`.

### 2.13 User → Notifications (One-to-Many)

```
accounts_user (1) ——————→ (N) notifications_notification
                   recipient_id (FK)
```

- Any User (Admin, Client, Guard) can receive notifications.
- **On Delete:** `CASCADE` — if a user is permanently removed, their notifications go with them. In practice, users are soft-deleted (deactivated), so notifications are preserved.

---

## 3. Referential Action Summary

| FK Relationship | On Delete | On Update | Rationale |
|---|---|---|---|
| Client → User | PROTECT | CASCADE | Cannot delete user with client profile |
| Guard → User | PROTECT | CASCADE | Cannot delete user with guard profile |
| Site → Client | PROTECT | CASCADE | Cannot delete client with sites |
| DutySchedule → Guard | PROTECT | CASCADE | Cannot delete guard with schedules |
| DutySchedule → Client | PROTECT | CASCADE | Cannot delete client with schedules |
| DutySchedule → Site | PROTECT | CASCADE | Cannot delete site with schedules |
| Attendance → Guard | PROTECT | CASCADE | Attendance history preserved |
| Attendance → Schedule | PROTECT | CASCADE | Cannot delete schedule with attendance |
| EmergencyAlert → Guard | PROTECT | CASCADE | Alert history preserved |
| EmergencyAlert → Site | SET NULL | CASCADE | Preserve alert if site removed |
| EmergencyAlert → Schedule | SET NULL | CASCADE | Preserve alert if schedule removed |
| Incident → Guard | PROTECT | CASCADE | Incident history preserved |
| Incident → Site | SET NULL | CASCADE | Preserve incident if site removed |
| Incident → Schedule | SET NULL | CASCADE | Preserve incident if schedule removed |
| Request → Guard | PROTECT | CASCADE | Request history preserved |
| Request → Site | SET NULL | CASCADE | Preserve request if site removed |
| Request → Schedule | SET NULL | CASCADE | Preserve request if schedule removed |
| Notification → User | CASCADE | CASCADE | Notifications follow user lifecycle |

> **Design principle:** Use `PROTECT` for core entities (guard, client, site, schedule) to prevent accidental data loss. Use `SET NULL` for optional references where the child record should survive parent removal. Use `CASCADE` only for lightweight auxiliary records (notifications).

---

## 4. Data Access Scoping Rules

### Client data isolation

A Client must only see data associated with their own Sites. The access chain is:

```
Client → Sites (via client_id)
       → Duty Schedules (via site_id on schedules where client_id matches)
       → Emergency Alerts (via site_id)
       → Incidents (via site_id)
       → Requests (via site_id)
```

**Implementation:** Backend API views must filter querysets by the authenticated Client's `client_id`. Never expose another Client's data by allowing arbitrary `site_id` or `client_id` in request parameters.

### Guard data scoping

A Guard sees only their own:
- Profile and assigned duties (`guard_id` filter)
- Attendance records (`guard_id` filter)
- Submitted alerts, incidents, requests (`guard_id` filter)
- Notifications (`recipient_id` filter)

### Admin data access

Admin has read access across all records. Write access is defined per module in the common project brief.

---

## 5. Entity-Relationship Notation Guide

For the ER diagram, the following notation is used:

| Symbol | Meaning |
|---|---|
| `PK` | Primary Key |
| `FK` | Foreign Key |
| `UQ` | Unique constraint |
| `——→` (line with arrow) | One-to-Many (arrow points to "many" side) |
| `←——→` (line with arrows both ends) | One-to-One |
| Solid line | Mandatory (NOT NULL FK) |
| Dashed line | Optional (NULLABLE FK) |

---

*END OF DATABASE_RELATIONSHIPS.md*
