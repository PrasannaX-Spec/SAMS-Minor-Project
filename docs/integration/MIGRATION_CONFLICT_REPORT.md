# Migration Conflict Report

## Summary
Across Phases 3–5 (`prasanna`, `khaleel`, `rj`), **zero Django migration conflicts or duplicate leaf nodes** occurred.

| Phase | App(s) | Migrations Applied | Dependencies Verified | Issues / Resolution |
|---|---|---|---|---|
| Phase 4 (`khaleel`) | `accounts`, `clients`, `guards`, `sites`, `scheduling` | `0001_initial` (all 5 apps) | `accounts.0001_initial` ← `clients`, `guards` ← `sites` ← `scheduling` | Applied cleanly to PostgreSQL `security_agency_db` (34 total migrations including Django/JWT). |
| Phase 5 (`rj`) | `notifications`, `attendance`, `emergency`, `incidents`, `requests` | `0001_initial` (all 5 apps) + `attendance.0002_attendance_db_protection` | Exact dependencies on `accounts`, `guards`, `sites`, `scheduling` `0001_initial` | `makemigrations --check --dry-run` reported `No changes detected`; PostgreSQL triggers `trg_protect_attendance` and `trg_prevent_attendance_delete` verified in `pg_trigger`. |
