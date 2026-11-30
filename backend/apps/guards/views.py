from django.db import transaction
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import MethodNotAllowed

from apps.accounts.models import UserRole
from apps.core.permissions import IsActiveAuthenticated, IsAdminRole, IsGuardRole
from apps.core.responses import success_response
from apps.guards.models import Guard
from apps.guards.serializers import (
    GuardClientSummarySerializer,
    GuardCreateSerializer,
    GuardReadSerializer,
    GuardUpdateSerializer,
)


class GuardViewSet(viewsets.ModelViewSet):
    """
    Manage Security Guards.
    - ADMIN: create, list, retrieve, update, deactivate/activate.
    - GUARD: read-only access strictly to own profile (/me/ or own ID).
    - CLIENT: read-only access strictly to guards assigned to Client's own sites.
    Hard deletion is disabled to preserve historical attendance and reports.
    """

    queryset = Guard.objects.select_related('user').all()
    filterset_fields = ['is_active']
    search_fields = ['full_name', 'phone_number', 'user__username', 'user__email']
    ordering_fields = ['id', 'full_name', 'created_at']
    http_method_names = ['get', 'post', 'patch', 'put', 'head', 'options']

    def get_permissions(self):
        if self.action in ['create', 'update', 'partial_update', 'deactivate', 'activate', 'destroy']:
            return [IsAdminRole()]
        if self.action == 'me':
            return [IsGuardRole()]
        return [IsActiveAuthenticated()]

    def get_queryset(self):
        qs = super().get_queryset()
        user = self.request.user
        if user.role == UserRole.ADMIN:
            return qs
        if user.role == UserRole.GUARD:
            return qs.filter(user=user)
        if user.role == UserRole.CLIENT:
            return qs.filter(duty_schedules__site__client__user=user).distinct()
        return qs.none()

    def get_serializer_class(self):
        if self.action == 'create':
            return GuardCreateSerializer
        if self.action in ['update', 'partial_update']:
            return GuardUpdateSerializer
        if self.request.user.is_authenticated and self.request.user.role == UserRole.CLIENT:
            return GuardClientSummarySerializer
        return GuardReadSerializer

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        guard = serializer.save()
        return success_response(
            data=GuardReadSerializer(guard).data,
            message='Guard created successfully',
            status_code=status.HTTP_201_CREATED,
        )

    def retrieve(self, request, *args, **kwargs):
        instance = self.get_object()
        serializer = self.get_serializer(instance)
        return success_response(
            data=serializer.data,
            message='Guard retrieved successfully',
        )

    def update(self, request, *args, **kwargs):
        partial = kwargs.pop('partial', False)
        instance = self.get_object()
        serializer = self.get_serializer(instance, data=request.data, partial=partial)
        serializer.is_valid(raise_exception=True)
        guard = serializer.save()
        return success_response(
            data=GuardReadSerializer(guard).data,
            message='Guard updated successfully',
        )

    def destroy(self, request, *args, **kwargs):
        raise MethodNotAllowed('DELETE', detail='Permanent deletion is disabled. Use deactivate instead.')

    @action(detail=False, methods=['get'], url_path='me')
    def me(self, request):
        guard = self.get_queryset().get(user=request.user)
        return success_response(
            data=GuardReadSerializer(guard).data,
            message='Guard profile retrieved successfully',
        )

    @action(detail=True, methods=['post'], url_path='deactivate')
    @transaction.atomic
    def deactivate(self, request, pk=None):
        guard = self.get_object()
        guard.is_active = False
        guard.save(update_fields=['is_active', 'updated_at'])
        guard.user.is_active = False
        guard.user.save(update_fields=['is_active', 'updated_at'])
        return success_response(
            data=GuardReadSerializer(guard).data,
            message='Guard deactivated successfully',
        )

    @action(detail=True, methods=['post'], url_path='activate')
    @transaction.atomic
    def activate(self, request, pk=None):
        guard = self.get_object()
        guard.is_active = True
        guard.save(update_fields=['is_active', 'updated_at'])
        guard.user.is_active = True
        guard.user.save(update_fields=['is_active', 'updated_at'])
        return success_response(
            data=GuardReadSerializer(guard).data,
            message='Guard activated successfully',
        )
