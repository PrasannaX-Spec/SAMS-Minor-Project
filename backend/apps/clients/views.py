from django.db import transaction
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import MethodNotAllowed

from apps.accounts.models import UserRole
from apps.clients.models import Client
from apps.clients.serializers import (
    ClientCreateSerializer,
    ClientReadSerializer,
    ClientUpdateSerializer,
)
from apps.core.permissions import IsAdminOrClientReadOnly, IsAdminRole, IsClientRole
from apps.core.responses import success_response


class ClientViewSet(viewsets.ModelViewSet):
    """
    Manage Client organizations.
    - ADMIN: create, list, retrieve, update, deactivate/activate.
    - CLIENT: read-only access strictly to own Client record.
    - GUARD: forbidden.
    Hard deletion is disabled to preserve historical records.
    """

    queryset = Client.objects.select_related('user').all()
    filterset_fields = ['is_active']
    search_fields = ['company_name', 'contact_person', 'contact_email', 'user__username', 'user__email']
    ordering_fields = ['id', 'company_name', 'created_at']
    http_method_names = ['get', 'post', 'patch', 'put', 'head', 'options']

    def get_permissions(self):
        if self.action in ['create', 'update', 'partial_update', 'deactivate', 'activate', 'destroy']:
            return [IsAdminRole()]
        if self.action == 'me':
            return [IsClientRole()]
        return [IsAdminOrClientReadOnly()]

    def get_queryset(self):
        qs = super().get_queryset()
        user = self.request.user
        if user.role == UserRole.CLIENT:
            return qs.filter(user=user)
        return qs

    def get_serializer_class(self):
        if self.action == 'create':
            return ClientCreateSerializer
        if self.action in ['update', 'partial_update']:
            return ClientUpdateSerializer
        return ClientReadSerializer

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        client = serializer.save()
        return success_response(
            data=ClientReadSerializer(client).data,
            message='Client created successfully',
            status_code=status.HTTP_201_CREATED,
        )

    def retrieve(self, request, *args, **kwargs):
        instance = self.get_object()
        return success_response(
            data=ClientReadSerializer(instance).data,
            message='Client retrieved successfully',
        )

    def update(self, request, *args, **kwargs):
        partial = kwargs.pop('partial', False)
        instance = self.get_object()
        serializer = self.get_serializer(instance, data=request.data, partial=partial)
        serializer.is_valid(raise_exception=True)
        client = serializer.save()
        return success_response(
            data=ClientReadSerializer(client).data,
            message='Client updated successfully',
        )

    def destroy(self, request, *args, **kwargs):
        raise MethodNotAllowed('DELETE', detail='Permanent deletion is disabled. Use deactivate instead.')

    @action(detail=False, methods=['get'], url_path='me')
    def me(self, request):
        client = self.get_queryset().get(user=request.user)
        return success_response(
            data=ClientReadSerializer(client).data,
            message='Client profile retrieved successfully',
        )

    @action(detail=True, methods=['post'], url_path='deactivate')
    @transaction.atomic
    def deactivate(self, request, pk=None):
        client = self.get_object()
        client.is_active = False
        client.save(update_fields=['is_active', 'updated_at'])
        client.user.is_active = False
        client.user.save(update_fields=['is_active', 'updated_at'])
        return success_response(
            data=ClientReadSerializer(client).data,
            message='Client deactivated successfully',
        )

    @action(detail=True, methods=['post'], url_path='activate')
    @transaction.atomic
    def activate(self, request, pk=None):
        client = self.get_object()
        client.is_active = True
        client.save(update_fields=['is_active', 'updated_at'])
        client.user.is_active = True
        client.user.save(update_fields=['is_active', 'updated_at'])
        return success_response(
            data=ClientReadSerializer(client).data,
            message='Client activated successfully',
        )
