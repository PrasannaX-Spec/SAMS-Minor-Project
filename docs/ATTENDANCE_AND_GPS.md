# Attendance, GPS Verification & Automated Absent Processing Guide

**Module:** `apps.attendance`  
**Owner:** RJ (Engine 2 — Logic & Rules)

---

## 1. GPS Geofence Verification Process

1. **Coordinate Validation:**
   - Both `latitude` and `longitude` are required and validated as finite decimal numbers within WGS84 bounds (`-90 <= latitude <= 90`, `-180 <= longitude <= 180`), quantized to 7 decimal places (`DecimalField(max_digits=10, decimal_places=7)`).
2. **Distance Calculation (Haversine):**
   - `calculate_haversine_distance_meters` computes the great-circle distance in meters between the device's submitted `(latitude, longitude)` and the assigned `Site`'s stored `(site.latitude, site.longitude)` using Earth radius `6,371,000.0` meters.
3. **Per-Site Geofence Enforcement:**
   - Distance is compared against `site.geofence_radius` (stored per site in `sites_site`). No global geofence radius is hardcoded.
   - Check-in and check-out are rejected with `400 Bad Request` if `distance > site.geofence_radius`.

---

## 2. Check-In & Check-Out Lifecycle & Concurrency

- **Server-Authoritative Time:** `timezone.now()` is used exclusively. Any timestamp sent by a mobile/web client is ignored.
- **Check-In (`perform_check_in`):**
  1. Executes inside `@transaction.atomic` with `DutySchedule.objects.select_for_update()`.
  2. Verifies active `Guard` profile, ownership (`schedule.guard_id == guard.id`), `SCHEDULED` status (not `CANCELLED` or `COMPLETED`), active `Site` & `Client`.
  3. Prevents duplicates: rejects if an `Attendance` row already exists for the `DutySchedule`, or if the guard has any open un-checked-out attendance session.
  4. Validates duty date matches server local date, time is not earlier than `start_time - ATTENDANCE_EARLY_CHECKIN_MINUTES` (default `30`), and shift `end_time` has not passed.
  5. Verifies site geofence.
  6. Assigns `PRESENT` if `now <= start_dt + ATTENDANCE_GRACE_PERIOD_MINUTES`, else `LATE`.
- **Check-Out (`perform_check_out`):**
  1. Executes inside `@transaction.atomic` with `Attendance.objects.select_for_update()`.
  2. Verifies guard ownership, active non-`ABSENT` record, and `check_out_time is None`.
  3. Verifies site geofence.
  4. Sets `check_out_time = timezone.now()`, coordinates, and `working_duration = check_out_time - check_in_time`.

---

## 3. Configuration Settings

| Setting / Env Var | Default | Purpose |
|---|---|---|
| `ATTENDANCE_GRACE_PERIOD_MINUTES` | `15` | Punctuality threshold separating `PRESENT` vs `LATE`, and delay before missed duties are marked `ABSENT`. |
| `ATTENDANCE_EARLY_CHECKIN_MINUTES` | `30` | Optional early check-in window before `DutySchedule.start_time` (defaults to 30 if unset in `settings.py`). |

---

## 4. Attendance Immutability & Database Protection

1. **API Layer:** `POST /attendance/`, `PUT`, `PATCH`, and `DELETE` are disabled (`405 Method Not Allowed`). `CLIENT` role is blocked (`403 Forbidden`).
2. **Django Admin:** `AttendanceAdmin` returns `False` for `has_add_permission`, `has_change_permission`, and `has_delete_permission`.
3. **Database Constraints:**
   - `OneToOneField` (`UNIQUE(schedule_id)`) prevents duplicate attendance per schedule.
   - `CHECK` constraints enforce `check_out_time > check_in_time`, valid statuses, coordinate bounds, and non-null check-in data for `PRESENT`/`LATE` vs null check-in data for `ABSENT`.
4. **PostgreSQL Triggers (`0002_attendance_db_protection`):**
   - `trg_protect_attendance` (`BEFORE UPDATE`) blocks changing `guard_id`, `schedule_id`, `check_in_time`, `check_in_latitude`, `check_in_longitude`, `status`, `created_at`, updating `ABSENT` records, or overwriting an already-recorded `check_out_time`.
   - `trg_prevent_attendance_delete` (`BEFORE DELETE`) blocks deleting rows from `attendance_attendance`.

---

## 5. Automated Absent Marking Process

Missed duties are marked `ABSENT` via the Django management command:

```bash
python manage.py mark_absent_duties
```

Optional flags:
- `--dry-run` — prints schedule IDs that would be marked `ABSENT` without writing to the DB.
- `--as-of <ISO-8601>` — evaluates missed duties against a specific timestamp (useful for testing/backfill).

### How Duplicate Processing Is Prevented
- Query filters `status='SCHEDULED'`, `duty_date <= local_today`, and `attendance__isnull=True`.
- Uses `select_for_update(skip_locked=True)` inside `@transaction.atomic` + `UNIQUE(schedule_id)`.

### Running in Development
Run manually or via a periodic loop / Windows Task Scheduler:
```powershell
cd backend
.\.venv\Scripts\python.exe manage.py mark_absent_duties
```

### Running in Production
Schedule every 5 minutes via **cron** or **systemd timer**:
```cron
*/5 * * * * /path/to/.venv/bin/python /path/to/backend/manage.py mark_absent_duties >> /var/log/sgims_absent.log 2>&1
```
