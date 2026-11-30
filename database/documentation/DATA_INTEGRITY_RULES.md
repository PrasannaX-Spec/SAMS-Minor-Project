# DATA INTEGRITY RULES — Security Agency Management System

**Version:** 1.0  
**Author:** Prasanna (Engine 1 — Data & Integrity)  
**Last Updated:** 2026-11-30

---

## Table of Contents

1. [Primary Key Integrity](#1-primary-key-integrity)
2. [Foreign Key and Referential Integrity](#2-foreign-key-and-referential-integrity)
3. [Unique Constraints](#3-unique-constraints)
4. [CHECK Constraints](#4-check-constraints)
5. [Nullability Rules](#5-nullability-rules)
6. [Attendance Integrity — Special Rules](#6-attendance-integrity--special-rules)
7. [Historical Record Preservation](#7-historical-record-preservation)
8. [Application-Level Validation Rules](#8-application-level-validation-rules)
9. [Concurrency and Transaction Rules](#9-concurrency-and-transaction-rules)
10. [Database-Level Protection Recommendations](#10-database-level-protection-recommendations)

---

## 1. Primary Key Integrity

All tables use auto-incrementing `BigAutoField` (PostgreSQL `bigint`) as their primary key.

| Table | PK Column | Type |
|---|---|---|
| `accounts_user` | `id` | `bigint` auto |
| `clients_client` | `id` | `bigint` auto |
| `guards_guard` | `id` | `bigint` auto |
| `sites_site` | `id` | `bigint` auto |
| `scheduling_dutyschedule` | `id` | `bigint` auto |
| `attendance_attendance` | `id` | `bigint` auto |
| `emergency_emergencyalert` | `id` | `bigint` auto |
| `incidents_incident` | `id` | `bigint` auto |
| `requests_request` | `id` | `bigint` auto |
| `notifications_notification` | `id` | `bigint` auto |

**Rule:** Primary keys are system-generated, immutable and never reused.

---

## 2. Foreign Key and Referential Integrity

All foreign key constraints and their referential actions are defined in [DATABASE_RELATIONSHIPS.md](DATABASE_RELATIONSHIPS.md).

**Key principles:**

| Principle | Implementation |
|---|---|
| Core entity protection | `ON DELETE PROTECT` for Guard, Client, Site, Schedule FKs |
| Optional reference survival | `ON DELETE SET NULL` for nullable Site/Schedule FKs on alerts/incidents/requests |
| Lightweight record cleanup | `ON DELETE CASCADE` only for Notifications |
| Update propagation | `ON UPDATE CASCADE` for all FKs |

**Critical rule:** Never bypass foreign key constraints. If a deletion is blocked by `PROTECT`, the correct action is to deactivate the record (set `is_active = false`), not to remove the constraint.

---

## 3. Unique Constraints

| Table | Column(s) | Constraint Type | Purpose |
|---|---|---|---|
| `accounts_user` | `username` | UNIQUE | Prevent duplicate usernames |
| `accounts_user` | `email` | UNIQUE | Prevent duplicate emails |
| `clients_client` | `user_id` | UNIQUE | Enforce one-to-one User↔Client |
| `guards_guard` | `user_id` | UNIQUE | Enforce one-to-one User↔Guard |
| `attendance_attendance` | `schedule_id` | UNIQUE | **Prevent duplicate attendance per duty** |

The `UNIQUE` constraint on `attendance_attendance.schedule_id` is the primary database-level mechanism to prevent duplicate attendance records for the same duty schedule.

---

## 4. CHECK Constraints

### 4.1 User role validation

```sql
ALTER TABLE accounts_user
ADD CONSTRAINT chk_user_role
CHECK (role IN ('ADMIN', 'CLIENT', 'GUARD'));
```

### 4.2 GPS coordinate validation

```sql
-- sites_site
ALTER TABLE sites_site
ADD CONSTRAINT chk_site_latitude CHECK (latitude >= -90 AND latitude <= 90);

ALTER TABLE sites_site
ADD CONSTRAINT chk_site_longitude CHECK (longitude >= -180 AND longitude <= 180);

ALTER TABLE sites_site
ADD CONSTRAINT chk_site_geofence_radius CHECK (geofence_radius > 0);
```

### 4.3 Schedule time validation

```sql
ALTER TABLE scheduling_dutyschedule
ADD CONSTRAINT chk_schedule_end_after_start CHECK (end_time > start_time);
```

### 4.4 Schedule status validation

```sql
ALTER TABLE scheduling_dutyschedule
ADD CONSTRAINT chk_schedule_status
CHECK (status IN ('SCHEDULED', 'COMPLETED', 'CANCELLED'));
```

### 4.5 Attendance time validation

```sql
ALTER TABLE attendance_attendance
ADD CONSTRAINT chk_attendance_checkout_after_checkin
CHECK (check_out_time IS NULL OR check_out_time > check_in_time);
```

### 4.6 Attendance status validation

```sql
ALTER TABLE attendance_attendance
ADD CONSTRAINT chk_attendance_status
CHECK (status IN ('PRESENT', 'LATE', 'ABSENT'));
```

### 4.7 Emergency alert status validation

```sql
ALTER TABLE emergency_emergencyalert
ADD CONSTRAINT chk_alert_status
CHECK (status IN ('PENDING', 'ACKNOWLEDGED', 'RESOLVED'));
```

### 4.8 Incident status validation

```sql
ALTER TABLE incidents_incident
ADD CONSTRAINT chk_incident_status
CHECK (status IN ('SUBMITTED', 'RESPONDED', 'RESOLVED'));
```

### 4.9 Request status validation

```sql
ALTER TABLE requests_request
ADD CONSTRAINT chk_request_status
CHECK (status IN ('SUBMITTED', 'RESPONDED', 'RESOLVED'));
```

### 4.10 Notification type validation

```sql
ALTER TABLE notifications_notification
ADD CONSTRAINT chk_notification_type
CHECK (notification_type IN ('EMERGENCY_ALERT', 'INCIDENT', 'REQUEST', 'SCHEDULE', 'GENERAL'));
```

**Django implementation:** These CHECK constraints can be added via Django's `Meta.constraints` using `models.CheckConstraint(check=..., name=...)`.

---

## 5. Nullability Rules

### 5.1 Mandatory fields (NOT NULL)

The following fields must never be null:

| Entity | Mandatory Columns |
|---|---|
| User | `username`, `email`, `password`, `role`, `is_active`, `date_joined`, `created_at`, `updated_at` |
| Client | `user_id`, `company_name`, `is_active`, `created_at`, `updated_at` |
| Guard | `user_id`, `full_name`, `phone_number`, `is_active`, `created_at`, `updated_at` |
| Site | `client_id`, `site_name`, `address`, `latitude`, `longitude`, `geofence_radius`, `is_active`, `created_at`, `updated_at` |
| Duty Schedule | `guard_id`, `client_id`, `site_id`, `duty_date`, `start_time`, `end_time`, `status`, `created_at`, `updated_at` |
| Attendance | `guard_id`, `schedule_id`, `check_in_time`, `check_in_latitude`, `check_in_longitude`, `status`, `created_at` |
| Emergency Alert | `guard_id`, `alert_timestamp`, `status`, `created_at`, `updated_at` |
| Incident | `guard_id`, `title`, `description`, `incident_timestamp`, `status`, `created_at`, `updated_at` |
| Request | `guard_id`, `title`, `description`, `request_timestamp`, `status`, `created_at`, `updated_at` |
| Notification | `recipient_id`, `title`, `message`, `notification_type`, `is_read`, `created_at` |

### 5.2 Nullable fields

| Entity | Nullable Columns | Reason |
|---|---|---|
| Client | `contact_person`, `contact_phone`, `contact_email`, `address` | Optional contact details |
| Guard | `address`, `emergency_contact_name`, `emergency_contact_phone`, `date_of_birth` | Optional personal details |
| Attendance | `check_out_time`, `check_out_latitude`, `check_out_longitude`, `working_duration` | Null until check-out occurs |
| Emergency Alert | `site_id`, `schedule_id`, `description`, `latitude`, `longitude`, `admin_response`, `response_timestamp` | Optional context and pending response |
| Incident | `site_id`, `schedule_id`, `admin_response`, `response_timestamp` | Optional association and pending response |
| Request | `site_id`, `schedule_id`, `admin_response`, `response_timestamp` | Optional association and pending response |
| Notification | `related_object_type`, `related_object_id` | Generic relation may not apply to all notifications |

---

## 6. Attendance Integrity — Special Rules

> **This is the most critical data integrity area.** Attendance records are system-controlled and must be protected from unauthorized modification.

### 6.1 Duplicate prevention

| Rule | Mechanism | Level |
|---|---|---|
| One attendance per duty | `UNIQUE(schedule_id)` | **Database** |
| Prevent double check-in | Application checks for existing attendance before creating | Application |
| Prevent double check-out | Application checks `check_out_time IS NOT NULL` | Application |

### 6.2 Temporal integrity

| Rule | Mechanism | Level |
|---|---|---|
| Check-out after check-in | `CHECK (check_out_time IS NULL OR check_out_time > check_in_time)` | **Database** |
| Server-authoritative timestamps | Backend uses `timezone.now()`, never client-submitted timestamps | Application |
| Grace period for late/absent | Configurable (default 15 min); backend calculates status | Application |

### 6.3 Lifecycle rules

| Event | Action | Allowed Modifications |
|---|---|---|
| Check-in | Create attendance record | Set: `check_in_time`, `check_in_latitude`, `check_in_longitude`, `status` |
| Check-out | Complete attendance record | Set: `check_out_time`, `check_out_latitude`, `check_out_longitude`, `working_duration` |
| Mark absent | Background/scheduled process | Set: `status = 'ABSENT'` (only if no check-in exists after grace) |

### 6.4 Immutability requirements

| Requirement | Implementation |
|---|---|
| No manual create | API does not expose a general "create attendance" endpoint. Only check-in creates the record. |
| No manual edit | API does not expose PUT/PATCH on attendance records. Only the check-out operation updates specific fields. |
| No manual delete | API does not expose DELETE on attendance records. DRF permissions deny `destroy()`. |
| Preserve on deactivation | Guard/Client/Site deactivation uses `is_active = false`; FKs use `ON DELETE PROTECT`. |

### 6.5 Recommended database-level protections

While Django application permissions are the primary enforcement, consider these additional PostgreSQL protections:

#### Option A: PostgreSQL trigger to prevent arbitrary updates (recommended)

```sql
-- Restrict updates on attendance to only check-out fields
CREATE OR REPLACE FUNCTION protect_attendance_record()
RETURNS TRIGGER AS $$
BEGIN
    -- Allow updating check-out fields only if currently null
    IF OLD.check_in_time IS DISTINCT FROM NEW.check_in_time THEN
        RAISE EXCEPTION 'Cannot modify check-in time after creation';
    END IF;
    IF OLD.check_in_latitude IS DISTINCT FROM NEW.check_in_latitude THEN
        RAISE EXCEPTION 'Cannot modify check-in latitude after creation';
    END IF;
    IF OLD.check_in_longitude IS DISTINCT FROM NEW.check_in_longitude THEN
        RAISE EXCEPTION 'Cannot modify check-in longitude after creation';
    END IF;
    IF OLD.guard_id IS DISTINCT FROM NEW.guard_id THEN
        RAISE EXCEPTION 'Cannot modify guard reference on attendance';
    END IF;
    IF OLD.schedule_id IS DISTINCT FROM NEW.schedule_id THEN
        RAISE EXCEPTION 'Cannot modify schedule reference on attendance';
    END IF;
    -- Allow check-out only if previously null
    IF OLD.check_out_time IS NOT NULL AND OLD.check_out_time IS DISTINCT FROM NEW.check_out_time THEN
        RAISE EXCEPTION 'Check-out time already recorded; cannot modify';
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_protect_attendance
BEFORE UPDATE ON attendance_attendance
FOR EACH ROW EXECUTE FUNCTION protect_attendance_record();
```

#### Option B: PostgreSQL trigger to prevent deletes

```sql
CREATE OR REPLACE FUNCTION prevent_attendance_delete()
RETURNS TRIGGER AS $$
BEGIN
    RAISE EXCEPTION 'Attendance records cannot be deleted';
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_prevent_attendance_delete
BEFORE DELETE ON attendance_attendance
FOR EACH ROW EXECUTE FUNCTION prevent_attendance_delete();
```

> **Note to backend team:** These triggers are recommendations for defense-in-depth. They can be applied via a Django migration using `migrations.RunSQL()`. They supplement, not replace, Django permission checks.

### 6.6 GPS/Geofence validation

| Rule | Level |
|---|---|
| Submitted coordinates must be within site's geofence radius | Application (backend) |
| Geofence calculation: Haversine formula comparing device coords with site coords | Application (backend) |
| Site's `geofence_radius` is configurable per site, not hardcoded globally | Database + Application |

---

## 7. Historical Record Preservation

### 7.1 Soft delete policy

| Entity | Deletion Method | Historical Impact |
|---|---|---|
| User | `is_active = false` | User record preserved; child records unaffected |
| Client | `is_active = false` | Sites, schedules, alerts associated with client remain |
| Guard | `is_active = false` | Attendance, alerts, incidents, requests remain |
| Site | `is_active = false` | Past schedules and reports remain |
| Duty Schedule | `status = 'CANCELLED'` | Record remains; linked attendance preserved |
| Attendance | **Never deleted** | Permanent record |
| Emergency Alert | **Never deleted** | Permanent record |
| Incident | **Never deleted** | Permanent record |
| Request | **Never deleted** | Permanent record |
| Notification | Can be deleted by cascade if user hard-deleted | In practice, users are soft-deleted so notifications survive |

### 7.2 Cascade protection chain

```
User (PROTECT) → Client/Guard (PROTECT) → Site (PROTECT) → Schedule (PROTECT) → Attendance
                                                           ↓ (SET NULL)
                                                     Emergency Alerts
                                                     Incidents
                                                     Requests
```

This chain ensures that no deletion of a parent entity can accidentally destroy historical operational records.

---

## 8. Application-Level Validation Rules

These rules cannot be enforced purely at the database level and must be implemented in Django models, serializers and views:

### 8.1 Duty schedule overlap prevention

```
Rule: A guard cannot have two duties with overlapping time ranges on the same date.
Implementation: Django model clean() method or serializer validation.
Query: Check for existing schedules where guard_id matches, duty_date matches,
       status != 'CANCELLED', and time ranges overlap.
```

### 8.2 Site-Client consistency

```
Rule: The site_id on a duty schedule must reference a site belonging to the
      specified client_id.
Implementation: Serializer validation — verify Site.objects.filter(id=site_id,
                client_id=client_id).exists()
```

### 8.3 Check-in prerequisites

```
Rule: Check-in requires:
  1. Guard is authenticated and active.
  2. A valid non-cancelled duty exists for the current date.
  3. No existing attendance record for that duty (enforced by UNIQUE constraint).
  4. Device GPS is within the site's geofence radius.
Implementation: Attendance view/serializer with guard-specific permission.
```

### 8.4 Check-out prerequisites

```
Rule: Check-out requires:
  1. Guard owns an active attendance record (check_in exists, check_out is NULL).
  2. Device GPS is within the site's geofence radius.
Implementation: Attendance view/serializer.
```

### 8.5 Attendance status calculation

```
Rule: Status is calculated by backend on check-in:
  - PRESENT: check_in_time <= scheduled_start_time + grace_period
  - LATE: check_in_time > scheduled_start_time + grace_period
  - ABSENT: No check-in after grace_period (set by scheduled process)
Implementation: Backend logic; default grace period = 15 minutes (configurable).
```

### 8.6 Client data isolation

```
Rule: Client API views must filter all querysets by the authenticated client's
      client_id, traversing through site_id where necessary.
Implementation: Django queryset filtering in views, plus DRF permission classes.
```

---

## 9. Concurrency and Transaction Rules

| Operation | Transaction Strategy |
|---|---|
| Check-in | Use `select_for_update()` on the DutySchedule to prevent race conditions; create Attendance in the same transaction. |
| Check-out | Use `select_for_update()` on the Attendance record; update check-out fields and calculate duration atomically. |
| Schedule creation with overlap check | Query for overlapping schedules inside a transaction with appropriate locking. |
| Admin response to alert/incident/request | Update status and response fields in one transaction; create notification in the same transaction. |
| Mark absent (scheduled process) | Batch query for unattended past duties; create ABSENT records in a transaction. |

**Django implementation:** Use `@transaction.atomic` decorator or `with transaction.atomic():` context manager.

---

## 10. Database-Level Protection Recommendations

### Summary of recommended protections by layer

| Layer | Protection | Status |
|---|---|---|
| **Database (PostgreSQL)** | Primary keys | ✅ Required |
| | Foreign keys with PROTECT/SET NULL | ✅ Required |
| | UNIQUE constraints | ✅ Required |
| | CHECK constraints | ✅ Required |
| | NOT NULL constraints | ✅ Required |
| | Indexes | ✅ Required |
| | Trigger: prevent attendance modification | ✅ Implemented (`attendance.0002_attendance_db_protection`) |
| | Trigger: prevent attendance deletion | ✅ Implemented (`attendance.0002_attendance_db_protection`) |
| **Application (Django)** | Model `clean()` validation | ✅ Required |
| | Serializer validation | ✅ Required |
| | DRF permission classes | ✅ Required |
| | `select_for_update()` for concurrency | ✅ Required |
| | `@transaction.atomic` for multi-step ops | ✅ Required |
| | Queryset filtering for data isolation | ✅ Required |

> **Defense in depth:** Database constraints catch bugs that bypass application validation. Application validation provides user-friendly error messages. Both layers are essential.

---

*END OF DATA_INTEGRITY_RULES.md*
