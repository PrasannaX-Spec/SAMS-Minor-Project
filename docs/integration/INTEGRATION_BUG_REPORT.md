# Integration Bug Report

## BUG-001: PostgreSQL `FOR UPDATE` Failure on Nullable Outer Joins (Resolved in Phase 5)
- **Severity:** High (blocked `mark_absent_duties` and Admin `/respond/` endpoints on PostgreSQL)
- **Phase Found:** Phase 5 (RJ integration tests against PostgreSQL 18)
- **Error:** `django.db.utils.NotSupportedError: FOR UPDATE cannot be applied to the nullable side of an outer join`
- **Affected Files:**
  - `backend/apps/notifications/services.py` (`respond_and_notify` used `select_for_update().select_related('guard', 'guard__user', 'site')` where `site` is nullable)
  - `backend/apps/attendance/services.py` (`mark_absent_duties` used `select_for_update(skip_locked=True)` with `attendance__isnull=True` outer join)
- **Root Cause:** SQLite ignores `SELECT ... FOR UPDATE`, whereas PostgreSQL rejects locking nullable outer-joined tables unless the target table is explicitly scoped with `of=('self',)`.
- **Resolution:** Updated `select_for_update(of=('self',))` in `apps/notifications/services.py` and `apps/attendance/services.py` (`perform_check_in`, `perform_check_out`, `mark_absent_duties`).
- **Verification:** Re-ran `python manage.py test apps.attendance apps.emergency apps.incidents apps.requests apps.notifications -v 2` against PostgreSQL 18 → **14/14 passed (`OK`)**.
