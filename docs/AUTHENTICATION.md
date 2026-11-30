# Authentication & Authorization Guide

**Module:** `apps.accounts` + `apps.core.permissions`  
**Stack:** Django + DRF + `djangorestframework-simplejwt` (with `token_blacklist`)

---

## 1. Unified Authentication Architecture
- Single custom user model: `accounts.User` (`AUTH_USER_MODEL = 'accounts.User'`).
- Roles enforced by `UserRole` choices and PostgreSQL `CHECK` constraint (`chk_user_role`):
  - `ADMIN`
  - `CLIENT`
  - `GUARD`
- Password hashing uses Django's built-in PBKDF2 SHA-256 hashers and `AUTH_PASSWORD_VALIDATORS` (minimum length 8, similarity, common password, numeric checks).
- Password hashes are **never** serialized or returned in any API response.

---

## 2. JWT Lifecycle & Token Blacklisting
Configured in `backend/config/settings.py`:
- **Access Token Lifetime:** `JWT_ACCESS_TOKEN_LIFETIME_MINUTES` (default `60` minutes).
- **Refresh Token Lifetime:** `JWT_REFRESH_TOKEN_LIFETIME_DAYS` (default `7` days).
- **Refresh Token Rotation:** Enabled (`ROTATE_REFRESH_TOKENS = True`, `BLACKLIST_AFTER_ROTATION = True`).
- **Custom Claims:** `username` and `role` are embedded in the JWT payload alongside `user_id`.

### Endpoints
1. `POST /api/v1/auth/login/`
   - Request: `{"username": "...", "password": "..."}`
   - Rejects inactive `User`, deactivated `Client` profile, or deactivated `Guard` profile with `401 Unauthorized`.
   - Response (`200`): `access`, `refresh`, and `user` summary (`id`, `username`, `email`, `role`, `client_id`, `guard_id`, etc.).
2. `POST /api/v1/auth/refresh/`
   - Request: `{"refresh": "..."}`
   - Returns rotated `access` and `refresh` tokens; blacklists the used refresh token.
3. `POST /api/v1/auth/logout/`
   - Requires `Authorization: Bearer <access>`.
   - Request: `{"refresh": "..."}`
   - Blacklists the refresh token so it can no longer refresh sessions.
4. `GET/PATCH /api/v1/auth/me/`
   - Returns authenticated user details; `PATCH` allows updating `first_name` and `last_name` only (role/active escalation is blocked).
5. `POST /api/v1/auth/change-password/`
   - Requires `current_password` and `new_password` (validated via Django password validators).

---

## 3. Role-Based Access Control (RBAC)
Shared DRF permission classes live in `apps/core/permissions.py`:
- `IsActiveAuthenticated`: Requires authenticated user with `is_active=True`.
- `IsAdminRole`: `role == 'ADMIN'`.
- `IsClientRole`: `role == 'CLIENT'`.
- `IsGuardRole`: `role == 'GUARD'`.
- `IsAdminOrClientReadOnly`: Full access for `ADMIN`; `GET/HEAD/OPTIONS` for `CLIENT`.
- `IsAdminOrGuardReadOnly`: Full access for `ADMIN`; `GET/HEAD/OPTIONS` for `GUARD`.

All invalid, malformed, expired, and blacklisted tokens are handled via `apps.core.exceptions.custom_exception_handler`, returning a consistent `401 Unauthorized` JSON error envelope.
