from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import MethodNotAllowed

from apps.accounts.models import UserRole
from apps.core.permissions import IsActiveAuthenticated, IsAdminRole
from apps.core.responses import success_response
from apps.sites.models import Site
from apps.sites.serializers import SiteReadSerializer, SiteWriteSerializer


class SiteViewSet(viewsets.ModelViewSet):
    """
    Manage Client Sites.
    - ADMIN: create, list, retrieve, update, deactivate/activate.
    - CLIENT: read-only access strictly to own sites.
    - GUARD: read-only access strictly to sites where Guard has assigned duties.
    Hard deletion is disabled to preserve historical records.
    """

    queryset = Site.objects.select_related('client', 'client__user').all()
    filterset_fields = ['client', 'is_active']
    search_fields = ['site_name', 'address', 'client__company_name']
    ordering_fields = ['id', 'site_name', 'created_at']
    http_method_names = ['get', 'post', 'patch', 'put', 'head', 'options']

    def get_permissions(self):
        if self.action in ['create', 'update', 'partial_update', 'deactivate', 'activate', 'destroy']:
            return [IsAdminRole()]
        return [IsActiveAuthenticated()]

    def get_queryset(self):
        qs = super().get_queryset()
        user = self.request.user
        if user.role == UserRole.ADMIN:
            return qs
        if user.role == UserRole.CLIENT:
            return qs.filter(client__user=user)
        if user.role == UserRole.GUARD:
            return qs.filter(duty_schedules__guard__user=user).distinct()
        return qs.none()

    def get_serializer_class(self):
        if self.action in ['create', 'update', 'partial_update']:
            return SiteWriteSerializer
        return SiteReadSerializer

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        site = serializer.save()
        return success_response(
            data=SiteReadSerializer(site).data,
            message='Site created successfully',
            status_code=status.HTTP_201_CREATED,
        )

    def retrieve(self, request, *args, **kwargs):
        instance = self.get_object()
        return success_response(
            data=SiteReadSerializer(instance).data,
            message='Site retrieved successfully',
        )

    def update(self, request, *args, **kwargs):
        partial = kwargs.pop('partial', False)
        instance = self.get_object()
        serializer = self.get_serializer(instance, data=request.data, partial=partial)
        serializer.is_valid(raise_exception=True)
        site = serializer.save()
        return success_response(
            data=SiteReadSerializer(site).data,
            message='Site updated successfully',
        )

    def destroy(self, request, *args, **kwargs):
        raise MethodNotAllowed('DELETE', detail='Permanent deletion is disabled. Use deactivate instead.')

    @action(detail=True, methods=['post'], url_path='deactivate')
    def deactivate(self, request, pk=None):
        site = self.get_object()
        site.is_active = False
        site.save(update_fields=['is_active', 'updated_at'])
        return success_response(
            data=SiteReadSerializer(site).data,
            message='Site deactivated successfully',
        )

    @action(detail=True, methods=['post'], url_path='activate')
    def activate(self, request, pk=None):
        site = self.get_object()
        site.is_active = True
        site.save(update_fields=['is_active', 'updated_at'])
        return success_response(
            data=SiteReadSerializer(site).data,
            message='Site activated successfully',
        )
