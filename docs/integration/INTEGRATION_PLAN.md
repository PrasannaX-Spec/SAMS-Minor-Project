# Integration Plan — Security Agency Management System (SAMS)

**Target Integration Branch:** `develop`  
**Release Branch:** `main` (protected; PR only after all phases & testing complete)

---

## Phased Integration Sequence

| Phase | Scope | Source Branch | Target Branch | Status |
|---|---|---|---|---|
| 1 | Repository Inspection | All | — | Completed |
| 2 | Establish `develop` Branch | `main` (`e068d8c`) | `develop` | Completed |
| 3 | Database Architecture & Integrity | `origin/prasanna` (`0a72f6a`) | `develop` | Completed |
| 4 | Backend Foundation (Django, Auth, Management, Scheduling) | `origin/khaleel` (`c91b85b`) | `develop` | Completed |
| 5 | Operational Backend (Attendance, GPS, Emergency, Incidents, Requests, Notifications) | `origin/rj` (`da96d2f`) | `develop` | Completed |
| 6 | Full Backend Verification (PostgreSQL migrate, server, tests) | `develop` | `develop` | Completed |
| 7 | Frontend Web & Mobile (Admin, Client, Guard apps) | `origin/naaz` (`b8dae13`) | `develop` | Completed |
| 8 | Complete Application Verification (10 E2E workflows) | `develop` | `develop` | Completed |
| 9 | API Test Suite & Newman Automation (200 cases) | `origin/karthik-testing` | `develop` | Pending approval |
| 10 | Functional, Integration & UI/E2E Testing | `origin/harsha-testing` | `develop` | Pending |
| 11 | Final Bug Fixing & Regression Verification | `develop` | `develop` | Pending |
| 12 | Final Release PR (`develop` → `main`) | `develop` | `main` | Pending |

---

## Identified Integration Watchpoints
1. **`.gitignore` collision (Phase 7):** Both `origin/khaleel` and `origin/naaz` contain a root `.gitignore`; merge both entries rather than overwriting.
2. **Database name `.env` setting (Phases 4–6):** `backend/config/settings.py` defaults `DB_NAME` to `security_agency_db`, while Prasanna's `DATABASE_IMPLEMENTATION_REPORT.md` documents `Security_Guard_Monitoring_System`. Configure `DB_NAME` via `backend/.env` (untracked).
3. **Emergency route prefix (Phase 5 & Phase 7):** Verify `naaz`'s frontend/mobile services against Khaleel's `config/urls.py` (`/api/v1/emergency-alerts/`) and RJ's `RJ_API_CONTRACT.md`.
