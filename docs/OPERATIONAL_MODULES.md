# Operational Modules Architecture & Ownership Guide (RJ)

**Owner:** RJ (Engine 2 — Logic & Rules)  
**Apps:** `apps.attendance`, `apps.emergency`, `apps.incidents`, `apps.requests`, `apps.notifications`

---

## 1. Shared Foundation Integration

All operational apps import Khaleel's foundation models directly via `ForeignKey` / `OneToOneField`:
- `accounts.User` (`settings.AUTH_USER_MODEL`)
- `guards.Guard`
- `sites.Site`
- `scheduling.DutySchedule`

No duplicate `User`, `Guard`, `Client`, `Site`, or `DutySchedule` models are defined.

---

## 2. Cross-Module Workflows

1. **Attendance ↔ Scheduling:** `Attendance.schedule` is a `OneToOneField` to `scheduling.DutySchedule`, enabling Khaleel's `apps.scheduling.services.schedule_has_attendance(schedule)` to block edits/cancellations once attendance exists.
2. **Emergency Alerts / Incidents / Requests ↔ Notifications:**
   - All Admin `respond` actions execute `apps.notifications.services.respond_and_notify(...)` inside `@transaction.atomic`.
   - Status updates, `admin_response`, `response_timestamp`, and persistent `Notification` creation commit atomically together.
   - `IncidentViewSet`, `RequestViewSet`, and `EmergencyAlertViewSet` share `BaseOperationalReportViewSet` (`apps.notifications.base_views`) to enforce uniform RBAC, site isolation for `CLIENT` users, and notification dispatch without duplicated logic.

---

## 3. Migration Dependencies

When `khaleel` and `rj` are merged into `develop`, verify migrations with:
```bash
python manage.py showmigrations
python manage.py migrate
```

RJ's `0001_initial` migrations depend directly on Khaleel's `0001_initial` migrations (`accounts`, `guards`, `sites`, `scheduling`).  
`attendance/migrations/0002_attendance_db_protection.py` installs PostgreSQL `BEFORE UPDATE` and `BEFORE DELETE` immutability triggers (skipped automatically if running on non-PostgreSQL backends).
