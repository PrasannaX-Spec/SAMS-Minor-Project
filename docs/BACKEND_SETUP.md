# Backend Setup & Integration Guide

**Repository:** `SGIMS-Minor-Project`  
**Stack:** Python 3.13+, Django 5.1.7, Django REST Framework 3.15.2, Simple JWT 5.5.0, PostgreSQL 17

---

## 1. Local Setup (Fresh Clone)

1. **Create PostgreSQL database:**
   ```sql
   CREATE DATABASE security_agency_db;
   ```
2. **Create and activate virtual environment:**
   ```powershell
   cd backend
   python -m venv .venv
   .\.venv\Scripts\Activate.ps1
   pip install -r requirements.txt
   ```
3. **Configure environment variables:**
   Copy `backend/.env.example` to `backend/.env` and set `SECRET_KEY`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_HOST`, `DB_PORT`, and `CORS_ALLOWED_ORIGINS`. Never commit `.env`.
4. **Apply migrations:**
   ```powershell
   python manage.py migrate
   ```
5. **Create initial Admin superuser:**
   ```powershell
   python manage.py createsuperuser
   ```
   *(Superusers are automatically assigned `role='ADMIN'`.)*
6. **Start development server:**
   ```powershell
   python manage.py runserver
   ```
   Verify health endpoint at `GET http://127.0.0.1:8000/api/v1/health/`.

---

## 2. Running Tests
```powershell
cd backend
python manage.py test apps.accounts apps.clients apps.guards apps.sites apps.scheduling -v 2
```

---

## 3. Integration Instructions for RJ (Operational Modules)
- Place each owned app under `backend/apps/<module>/`:
  - `attendance`, `emergency`, `incidents`, `requests`, `notifications`
- Set `name = 'apps.<module>'` and `label = '<module>'` in each `AppConfig` (e.g., `name = 'apps.requests'`, `label = 'requests'`).
- `config/settings.py` automatically adds `apps.<module>` to `INSTALLED_APPS` when `backend/apps/<module>/__init__.py` exists.
- `config/urls.py` automatically mounts `apps.<module>.urls` under `/api/v1/...` when `backend/apps/<module>/urls.py` exists.
- Always run targeted migrations per owned app (`python manage.py makemigrations attendance`) after pulling latest `develop`.
