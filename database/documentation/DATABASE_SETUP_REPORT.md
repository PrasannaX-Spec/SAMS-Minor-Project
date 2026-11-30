# DATABASE SETUP REPORT — Security Agency Management System (SGIMS)

**Version:** 1.0  
**Author:** Prasanna (Engine 1 — Data & Integrity)  
**Target Database:** `Security_Guard_Monitoring_System` (PostgreSQL 18, UTF8)  
**Last Updated:** 2026-12-01

---

## 1. Setup Summary

- **PostgreSQL Server:** `postgresql-x64-18` running on `127.0.0.1:5432`
- **Database:** `Security_Guard_Monitoring_System` (Encoding: `UTF8`, Owner: `postgres`)
- **Django Verification Environment:** Isolated temporary workspace combining `origin/khaleel` (`c91b85b`) + `origin/rj` (`da96d2f`) with `Django 5.1.7` and `psycopg 3.2.6`
- **System Check:** `python manage.py check` → `System check identified no issues (0 silenced).`
- **Migration Sync Check:** `python manage.py makemigrations --check --dry-run` → `No changes detected`
- **Migrations Applied:** `40/40` migrations applied cleanly (`OK`), including `attendance.0002_attendance_db_protection`

---

## 2. Schema & Integrity Verification Results

| Check | Result | Details |
|---|---|---|
| Database connectivity & encoding | **PASS** | `Security_Guard_Monitoring_System`, `UTF8`, owner `postgres` |
| 10 core tables created | **PASS** | `accounts_user`, `clients_client`, `guards_guard`, `sites_site`, `scheduling_dutyschedule`, `attendance_attendance`, `emergency_emergencyalert`, `incidents_incident`, `requests_request`, `notifications_notification` |
| Foreign keys verified | **PASS** | All 18 FKs present (`DEFERRABLE INITIALLY DEFERRED`) |
| Indexes verified | **PASS** | 68 indexes across the 10 tables |
| Triggers verified | **PASS** | `trg_protect_attendance` (`BEFORE UPDATE`) and `trg_prevent_attendance_delete` (`BEFORE DELETE`) on `attendance_attendance` |
| Negative & positive integrity tests | **PASS (12/12)** | Check-in, duplicate rejection, checkout > checkin, trigger immutability, one-time checkout, repeated checkout rejection, delete rejection, role/lat/schedule CHECKs, FK protection, overlapping `DutySchedule.clean()` |
| Clean state after rolled-back tests | **PASS** | `accounts_user = 0`, `attendance_attendance = 0` |

For full constraint tables, SQL queries, trigger definitions, and coordination notes, see [DATABASE_IMPLEMENTATION_REPORT.md](DATABASE_IMPLEMENTATION_REPORT.md).

---

*END OF DATABASE_SETUP_REPORT.md*
