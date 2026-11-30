# User, Client, Guard, and Site Management Guide

**Modules:** `apps.accounts`, `apps.clients`, `apps.guards`, `apps.sites`

---

## 1. Role Capabilities

### Admin (`ADMIN`)
- Create, list, view, update, deactivate, and reactivate **Guards** (`/api/v1/guards/`).
- Create, list, view, update, deactivate, and reactivate **Clients** (`/api/v1/clients/`).
- Create, list, view, update, deactivate, and reactivate **Sites** (`/api/v1/sites/`).
- View all system users (`/api/v1/auth/users/`).

### Client (`CLIENT`)
- Strictly **read-only** across all endpoints.
- Can view only their own Client record (`/api/v1/clients/` or `/api/v1/clients/me/`).
- Can view only their own Sites (`/api/v1/sites/`).
- Can view only Guards assigned to their Sites (`/api/v1/guards/`), using `GuardClientSummarySerializer` (`id`, `full_name`, `phone_number`, `is_active`) without exposing residential address, DOB, or emergency contacts.
- Cannot access another Client's data by modifying URL IDs or query parameters (`?client=...`); queryset scoping executes before filters.

### Guard (`GUARD`)
- Read-only profile access via `/api/v1/guards/me/` or own `/api/v1/guards/{id}/`.
- Can view Sites where they have assigned duties (`/api/v1/sites/`).
- Cannot view other Guards, Clients, or unassigned Sites.

---

## 2. Historical Record Preservation (Deactivation vs. Deletion)
- Hard HTTP `DELETE` is disabled (`405 Method Not Allowed`) on `clients`, `guards`, and `sites`.
- All foreign keys linking `Client`, `Guard`, `Site`, and `DutySchedule` use `on_delete=models.PROTECT`.
- Deactivating a Guard (`POST /api/v1/guards/{id}/deactivate/`) or Client (`POST /api/v1/clients/{id}/deactivate/`) atomically sets `is_active = False` on both the profile and the linked `User` record, blocking future logins and new duty assignments while preserving all historical schedules, attendance, alerts, incidents, and requests.

---

## 3. Site Geospatial Rules (`apps.sites.Site`)
Each site requires:
- `client` (must be an active Client)
- `site_name`, `address`
- `latitude` (`-90` to `90`, `Decimal(10, 7)`)
- `longitude` (`-180` to `180`, `Decimal(10, 7)`)
- `geofence_radius` (`> 0` meters, `Decimal(8, 2)`, default `100.00`)
- `is_active` (`true`/`false`)

Enforced both in serializer validation and PostgreSQL `CHECK` constraints (`chk_site_latitude`, `chk_site_longitude`, `chk_site_geofence_radius`).
