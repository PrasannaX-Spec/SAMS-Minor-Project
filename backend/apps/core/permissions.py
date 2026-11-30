from rest_framework.permissions import BasePermission


class IsActiveAuthenticated(BasePermission):
    """Require an authenticated, active user account."""

    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and request.user.is_active)


class IsAdminRole(IsActiveAuthenticated):
    """Allow access only to active users with the ADMIN role."""

    def has_permission(self, request, view):
        return super().has_permission(request, view) and request.user.role == 'ADMIN'


class IsClientRole(IsActiveAuthenticated):
    """Allow access only to active users with the CLIENT role."""

    def has_permission(self, request, view):
        return super().has_permission(request, view) and request.user.role == 'CLIENT'


class IsGuardRole(IsActiveAuthenticated):
    """Allow access only to active users with the GUARD role."""

    def has_permission(self, request, view):
        return super().has_permission(request, view) and request.user.role == 'GUARD'


class IsAdminOrClientReadOnly(IsActiveAuthenticated):
    """Admin has full access; active Client has read-only access."""

    def has_permission(self, request, view):
        if not super().has_permission(request, view):
            return False
        if request.user.role == 'ADMIN':
            return True
        if request.user.role == 'CLIENT' and request.method in ('GET', 'HEAD', 'OPTIONS'):
            return True
        return False


class IsAdminOrGuardReadOnly(IsActiveAuthenticated):
    """Admin has full access; active Guard has read-only access."""

    def has_permission(self, request, view):
        if not super().has_permission(request, view):
            return False
        if request.user.role == 'ADMIN':
            return True
        if request.user.role == 'GUARD' and request.method in ('GET', 'HEAD', 'OPTIONS'):
            return True
        return False
