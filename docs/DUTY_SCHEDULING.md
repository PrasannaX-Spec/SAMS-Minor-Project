# Duty Scheduling Guide

**Module:** `apps.scheduling`  
**Model:** `scheduling.DutySchedule` (PostgreSQL table `scheduling_dutyschedule`)

---

## 1. Schema & Statuses
Fields:
- `guard` (`FK -> guards.Guard`, `PROTECT`)
- `client` (`FK -> clients.Client`, `PROTECT`)
- `site` (`FK -> sites.Site`, `PROTECT`)
- `duty_date` (`date`)
- `start_time` (`time`)
- `end_time` (`time`)
- `status`: `SCHEDULED` (default), `COMPLETED`, `CANCELLED`

Database constraints:
- `chk_schedule_end_after_start`: `end_time > start_time`
- `chk_schedule_status`: `status IN ('SCHEDULED', 'COMPLETED', 'CANCELLED')`

---

## 2. Validation & Concurrency Rules
1. **Valid time range**: `end_time` must be strictly after `start_time`.
2. **Client-Site consistency**: `site.client_id` must equal `client.id`.
3. **Active entities required**: Guard, Guard's user, Client, Client's user, and Site must all have `is_active=True` when scheduling or updating an active duty.
4. **Overlap prevention**: A guard cannot have two non-cancelled schedules on the same `duty_date` where `existing.start_time < new_end_time` and `existing.end_time > new_start_time`. Back-to-back shifts (e.g., `08:00–12:00` and `12:00–16:00`) are allowed.
5. **Race-condition safety**: `create` and `update` execute inside `@transaction.atomic` with `Guard.objects.select_for_update()` locking before the overlap check.
6. **Cancelled/Completed immutability**: Schedules in `CANCELLED` or `COMPLETED` status cannot be modified or re-cancelled. Cancelled slots do not block future non-overlapping schedules.
7. **Attendance cross-check**: `apps.scheduling.services.schedule_has_attendance(schedule)` checks `attendance.Attendance` (when RJ's `attendance` app is registered) and blocks schedule updates or cancellations if an attendance record exists.
8. **History preservation**: Hard HTTP `DELETE` is blocked (`405`). Use `POST /api/v1/schedules/{id}/cancel/`.

---

## 3. Endpoints
- `POST /api/v1/schedules/` (`ADMIN`) — Create schedule
- `GET /api/v1/schedules/` (`ADMIN` all, `CLIENT` own sites, `GUARD` own duties) — Filterable by `guard`, `client`, `site`, `duty_date`, `status`, `date_from`, `date_to`
- `GET /api/v1/schedules/{id}/` (role-scoped) — Retrieve schedule
- `PATCH` / `PUT /api/v1/schedules/{id}/` (`ADMIN`) — Update schedule
- `POST /api/v1/schedules/{id}/cancel/` (`ADMIN`) — Cancel schedule
- `GET /api/v1/schedules/by-guard/{guard_id}/` (`ADMIN`, own `GUARD`, `CLIENT` scoped to own sites)
- `GET /api/v1/schedules/by-client/{client_id}/` (`ADMIN`, own `CLIENT`)
- `GET /api/v1/schedules/by-site/{site_id}/` (`ADMIN`, own `CLIENT`, `GUARD` scoped to own duties)
