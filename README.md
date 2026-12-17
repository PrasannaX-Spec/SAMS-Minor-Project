# SAMS — Security Agency Management System

A full-stack **Security Agency Management System (SAMS)** built for managing security guards, client organizations, physical sites, non-overlapping duty schedules, GPS-geofenced attendance, unified emergency alerts, incident reports, guard requests, and real-time in-app notifications.

---

## Core User Roles

| Role | Platform | Capabilities |
|---|---|---|
| **Admin** | React Web App | Manage Guards, Clients, Sites, and Duty Schedules; monitor Attendance (read-only); respond to Emergency Alerts, Incidents, and Requests with real-time audible/toast notifications. |
| **Client** | React Web App | Read-only monitoring scoped strictly to the Client's own sites: assigned Guards, Duty Schedules, Emergency Alerts, Incidents, Requests, and Admin responses. |
| **Guard** | React Native / Expo App | View assigned duties, perform one-tap GPS-geofenced Check-In / Check-Out, submit Emergency Alerts, Incidents, and Requests, and receive real-time audible + floating Admin response notifications. |

---

## Technology Stack

| Layer | Technology |
|---|---|
| **Database** | PostgreSQL 18 (`Security_Guard_Monitoring_System`) |
| **Backend** | Python 3.13, Django 5.1.7, Django REST Framework 3.15.2 |
| **Authentication** | JWT via `djangorestframework-simplejwt` (`AUTH_USER_MODEL = 'accounts.User'`) |
| **Web Frontend** | React 18 (`react-scripts`), Axios, `lucide-react` |
| **Mobile App** | React Native 0.73.2 + Expo `~50.0.0` (Native & Mobile Web) |
| **API Docs** | OpenAPI / Swagger via `drf-spectacular` (`/api/v1/docs/`) |

---

## Key Features & Data Integrity

- **10-Table Normalized PostgreSQL Schema:** `accounts_user`, `clients_client`, `guards_guard`, `sites_site`, `scheduling_dutyschedule`, `attendance_attendance`, `emergency_emergencyalert`, `incidents_incident`, `requests_request`, and `notifications_notification`.
- **System-Controlled Attendance Immutability:**
  - Enforced at both Django ORM and PostgreSQL levels (`UNIQUE(schedule_id)` + `CHECK` constraints).
  - Protected by PostgreSQL triggers (`trg_protect_attendance` `BEFORE UPDATE` and `trg_prevent_attendance_delete` `BEFORE DELETE`) allowing only the one-time check-out transition while blocking arbitrary edits or deletions.
- **Configurable Site Geofencing:** Each site stores its own `latitude`, `longitude`, and `geofence_radius`, validated server-side on check-in and check-out.
- **Unified Emergency Alert:** Single streamlined Panic/SOS workflow (`PENDING → ACKNOWLEDGED → RESOLVED`).
- **Real-Time Notifications:** Audible alerts + 3-second floating toast notifications across Web (Admin & Client) and Mobile (Guard), backed by persistent PostgreSQL notification records.
- **Responsive Emerald SaaS UI:** Clean white/light-grey surfaces, forest/emerald-green accents, analytics charts, mobile drawer navigation, pull-to-refresh, and header Back/Refresh controls.

---

## Repository Structure

```text
Final_minor/
├── backend/                  # Django REST Framework API & migrations
│   ├── apps/                 # accounts, clients, guards, sites, scheduling, attendance, emergency, incidents, requests, notifications, core
│   ├── config/               # Django settings, URL routing (/api/v1/)
│   ├── .env.example
│   ├── manage.py
│   └── requirements.txt
├── web/                      # React Web Application (Admin & Client Portals)
│   ├── public/
│   └── src/
├── mobile/                   # React Native / Expo Application (Guard App)
│   ├── app.json
│   └── src/
├── database/                 # Engine 1: PostgreSQL Architecture & Verification
│   ├── documentation/        # Schema, Relationships, Integrity Rules, Design & Implementation Reports
│   └── er-diagram/           # ER_DIAGRAM.png
├── docs/                     # API Contract & Setup Guides
├── testing/                  # Postman & Functional/Integration Test Deliverables
├── database_queries_reference.sql
└── README.md
```

---

## Running Locally (Windows PowerShell)

### Prerequisites
- PostgreSQL running with database `Security_Guard_Monitoring_System`
- `backend/.env` configured from `backend/.env.example` (set `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `SECRET_KEY`, and `TIME_ZONE=Asia/Kolkata`)

### 1. Backend (`http://127.0.0.1:8000`)
```powershell
cd d:\Final_minor\backend
.\venv\Scripts\Activate.ps1
python manage.py migrate
python manage.py runserver 0.0.0.0:8000
```
- **Health Check:** `http://127.0.0.1:8000/api/v1/health/`
- **Swagger API Docs:** `http://127.0.0.1:8000/api/v1/docs/`

### 2. Web App — Admin & Client (`http://localhost:3000`)
```powershell
cd d:\Final_minor\web
npm install
npm start
```

### 3. Mobile App — Guard (`http://localhost:8081`)
```powershell
cd d:\Final_minor\mobile
npm install
npx expo start --web --clear
```
- On the same Wi-Fi/hotspot, open `http://<YOUR_PC_IPv4>:8081` in your phone's browser.

---

## Documentation Index

- **Database Schema:** [DATABASE_SCHEMA.md](database/documentation/DATABASE_SCHEMA.md)
- **Relationships & Scoping:** [DATABASE_RELATIONSHIPS.md](database/documentation/DATABASE_RELATIONSHIPS.md)
- **Data Integrity & Triggers:** [DATA_INTEGRITY_RULES.md](database/documentation/DATA_INTEGRITY_RULES.md)
- **Database Design & ADRs:** [DATABASE_DESIGN.md](database/documentation/DATABASE_DESIGN.md)
- **Implementation & Verification Report:** [DATABASE_IMPLEMENTATION_REPORT.md](database/documentation/DATABASE_IMPLEMENTATION_REPORT.md)
- **ER Diagram:** [ER_DIAGRAM.png](database/er-diagram/ER_DIAGRAM.png)
- **SQL Reference Queries:** [database_queries_reference.sql](database_queries_reference.sql)
- **API Contract:** [API_CONTRACT.md](docs/API_CONTRACT.md)
