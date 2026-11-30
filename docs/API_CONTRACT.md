# API Contract — Security Agency Management System

**Version:** 1.0  
**Base Prefix:** `/api/v1/`  
**Authentication:** Bearer JWT (`Authorization: Bearer <access_token>`)  
**Maintained Jointly By:** Khaleel (Foundation & Management) & RJ (Operational Modules)

---

## 1. Standard Response & Error Format

### Success Response (Single Resource / Action)
```json
{
  "success": true,
  "message": "Operation successful",
  "data": {}
}
```

### Success Response (Paginated List)
Query params: `?page=1&page_size=20` (max `100`).
```json
{
  "success": true,
  "message": "Records retrieved successfully",
  "data": {
    "count": 1,
    "next": null,
    "previous": null,
    "results": []
  }
}
```

### Error Response
```json
{
  "success": false,
  "message": "Validation failed.",
  "data": null,
  "errors": {}
}
```

### Standard HTTP Status Codes
- `200 OK` — Read, update, login, logout, status transition
- `201 Created` — Resource created
- `400 Bad Request` — Validation or domain-rule failure
- `401 Unauthorized` — Missing, invalid, expired, or blacklisted JWT
- `403 Forbidden` — Authenticated user lacks role or object permission
- `404 Not Found` — Record missing or outside caller's isolated scope
- `405 Method Not Allowed` — Hard DELETE blocked to preserve history
- `409 Conflict` — Database `PROTECT` constraint violation

---

## 2. Shared Models & Integration Paths for RJ

RJ must import Khaleel's models directly rather than recreating them:

| App Label | Model Import Path | Table Name | Key Fields |
|---|---|---|---|
| `accounts` | `apps.accounts.models.User` | `accounts_user` | `id`, `username`, `email`, `role` (`ADMIN`/`CLIENT`/`GUARD`), `is_active` |
| `clients` | `apps.clients.models.Client` | `clients_client` | `id`, `user` (1:1), `company_name`, `is_active` |
| `guards` | `apps.guards.models.Guard` | `guards_guard` | `id`, `user` (1:1), `full_name`, `phone_number`, `is_active` |
| `sites` | `apps.sites.models.Site` | `sites_site` | `id`, `client` (FK), `site_name`, `latitude`, `longitude`, `geofence_radius`, `is_active` |
| `scheduling` | `apps.scheduling.models.DutySchedule` | `scheduling_dutyschedule` | `id`, `guard`, `client`, `site`, `duty_date`, `start_time`, `end_time`, `status` (`SCHEDULED`/`COMPLETED`/`CANCELLED`) |

Shared backend utilities available in `apps.core`:
- `apps.core.responses`: `success_response`, `error_response`
- `apps.core.permissions`: `IsActiveAuthenticated`, `IsAdminRole`, `IsClientRole`, `IsGuardRole`, `IsAdminOrClientReadOnly`, `IsAdminOrGuardReadOnly`
- `apps.core.pagination`: `StandardResultsSetPagination`

---

## 3. Implemented Endpoints (Khaleel)

### Health & Docs
| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| `GET` | `/api/v1/health/` | Public | Service health check |
| `GET` | `/api/v1/schema/` | Authenticated / Configured | OpenAPI 3 schema |
| `GET` | `/api/v1/docs/` | Authenticated / Configured | Swagger UI |

### Authentication & Users (`/api/v1/auth/`)
| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| `POST` | `/api/v1/auth/login/` | Public | Obtain `access`, `refresh`, and `user` profile |
| `POST` | `/api/v1/auth/refresh/` | Public | Rotate refresh token & get new access token |
| `POST` | `/api/v1/auth/logout/` | Authenticated | Blacklist `refresh` token |
| `GET` | `/api/v1/auth/me/` | Authenticated | View current user profile (`client_id` / `guard_id` included) |
| `PATCH` | `/api/v1/auth/me/` | Authenticated | Update own `first_name` / `last_name` |
| `POST` | `/api/v1/auth/change-password/` | Authenticated | Change own password (`current_password`, `new_password`) |
| `GET` | `/api/v1/auth/users/` | `ADMIN` | List users (filters: `role`, `is_active`, `search`) |

### Clients (`/api/v1/clients/`)
| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| `GET` | `/api/v1/clients/` | `ADMIN` (all), `CLIENT` (own only) | List clients (`is_active`, `search`) |
| `POST` | `/api/v1/clients/` | `ADMIN` | Create `CLIENT` user + `Client` profile |
| `GET` | `/api/v1/clients/me/` | `CLIENT` | Retrieve own client profile |
| `GET` | `/api/v1/clients/{id}/` | `ADMIN`, `CLIENT` (own only) | Retrieve client details |
| `PATCH`/`PUT` | `/api/v1/clients/{id}/` | `ADMIN` | Update client details |
| `POST` | `/api/v1/clients/{id}/deactivate/` | `ADMIN` | Deactivate client & linked user (preserves history) |
| `POST` | `/api/v1/clients/{id}/activate/` | `ADMIN` | Reactivate client & linked user |

### Guards (`/api/v1/guards/`)
| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| `GET` | `/api/v1/guards/` | `ADMIN` (all), `GUARD` (own), `CLIENT` (assigned to own sites, summary fields) | List guards (`is_active`, `search`) |
| `POST` | `/api/v1/guards/` | `ADMIN` | Create `GUARD` user + `Guard` profile |
| `GET` | `/api/v1/guards/me/` | `GUARD` | Retrieve own guard profile |
| `GET` | `/api/v1/guards/{id}/` | `ADMIN`, `GUARD` (own), `CLIENT` (assigned to own sites) | Retrieve guard details |
| `PATCH`/`PUT` | `/api/v1/guards/{id}/` | `ADMIN` | Update guard details |
| `POST` | `/api/v1/guards/{id}/deactivate/` | `ADMIN` | Deactivate guard & linked user (preserves history) |
| `POST` | `/api/v1/guards/{id}/activate/` | `ADMIN` | Reactivate guard & linked user |

### Sites (`/api/v1/sites/`)
| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| `GET` | `/api/v1/sites/` | `ADMIN` (all), `CLIENT` (own), `GUARD` (assigned sites) | List sites (`client`, `is_active`, `search`) |
| `POST` | `/api/v1/sites/` | `ADMIN` | Create site for active client (`latitude`, `longitude`, `geofence_radius`) |
| `GET` | `/api/v1/sites/{id}/` | `ADMIN`, `CLIENT` (own), `GUARD` (assigned) | Retrieve site details |
| `PATCH`/`PUT` | `/api/v1/sites/{id}/` | `ADMIN` | Update site details |
| `POST` | `/api/v1/sites/{id}/deactivate/` | `ADMIN` | Deactivate site |
| `POST` | `/api/v1/sites/{id}/activate/` | `ADMIN` | Activate site |

### Duty Schedules (`/api/v1/schedules/`)
| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| `GET` | `/api/v1/schedules/` | `ADMIN` (all), `CLIENT` (own sites), `GUARD` (own duties) | List schedules (`guard`, `client`, `site`, `duty_date`, `status`, `date_from`, `date_to`) |
| `POST` | `/api/v1/schedules/` | `ADMIN` | Create duty schedule |
| `GET` | `/api/v1/schedules/{id}/` | `ADMIN`, `CLIENT` (own sites), `GUARD` (own duty) | Retrieve schedule details |
| `PATCH`/`PUT` | `/api/v1/schedules/{id}/` | `ADMIN` | Update non-cancelled/non-completed schedule without attendance |
| `POST` | `/api/v1/schedules/{id}/cancel/` | `ADMIN` | Cancel schedule (blocked if attendance exists or already completed/cancelled) |
| `GET` | `/api/v1/schedules/by-guard/{guard_id}/` | `ADMIN`, `GUARD` (own), `CLIENT` (own sites) | View schedules for a guard |
| `GET` | `/api/v1/schedules/by-client/{client_id}/` | `ADMIN`, `CLIENT` (own) | View schedules for a client |
| `GET` | `/api/v1/schedules/by-site/{site_id}/` | `ADMIN`, `CLIENT` (own), `GUARD` (own duties at site) | View schedules for a site |

---

## 4. Reserved Operational Prefixes (RJ)

`config/urls.py` automatically mounts RJ's modules once their `urls.py` files exist:

| App Path | Route Prefix | Owner |
|---|---|---|
| `apps.attendance` | `/api/v1/attendance/` | RJ |
| `apps.emergency` | `/api/v1/emergency-alerts/` | RJ |
| `apps.incidents` | `/api/v1/incidents/` | RJ |
| `apps.requests` | `/api/v1/requests/` | RJ |
| `apps.notifications` | `/api/v1/notifications/` | RJ |

*(Note: Because `apps/requests` is imported as `apps.requests`, Python's top-level `requests` library is not shadowed.)*
