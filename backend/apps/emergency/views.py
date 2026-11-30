from rest_framework import mixins, status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import MethodNotAllowed, PermissionDenied

from apps.accounts.models import UserRole
from apps.core.permissions import IsActiveAuthenticated, IsAdminRole, IsGuardRole
from apps.core.responses import success_response
from apps.emergency.filters import EmergencyAlertFilter
from apps.emergency.models import EmergencyAlert, EmergencyAlertStatus
from apps.emergency.serializers import (
    EmergencyAlertCreateSerializer,
    EmergencyAlertReadSerializer,
    EmergencyAlertRespondSerializer,
)
from apps.guards.models import Guard
from apps.notifications.models import NotificationType
from apps.notifications.services import respond_and_notify


class EmergencyAlertViewSet(
    mixins.CreateModelMixin,
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    viewsets.GenericViewSet,
):
    """
    Unified Emergency Alert endpoints (replacing separate Panic/SOS features).
    - GUARD: submit alert and view own submitted alerts.
    - ADMIN: view all alerts and respond/update status (triggers Guard notification).
    - CLIENT: read-only access strictly to alerts for own sites.
    """

    queryset = EmergencyAlert.objects.select_related(
        'guard',
        'guard__user',
        'site',
        'site__client',
        'schedule',
    ).all()
    filterset_class = EmergencyAlertFilter
    search_fields = ['description', 'guard__full_name', 'site__site_name', 'admin_response']
    ordering_fields = ['id', 'alert_timestamp', 'status', 'created_at']
    http_method_names = ['get', 'post', 'head', 'options']

    def get_permissions(self):
        if self.action == 'create':
            return [IsGuardRole()]
        if self.action == 'respond':
            return [IsAdminRole()]
        return [IsActiveAuthenticated()]

    def get_queryset(self):
        qs = super().get_queryset()
        user = self.request.user
        if user.role == UserRole.ADMIN:
            return qs
        if user.role == UserRole.GUARD:
            return qs.filter(guard__user=user)
        if user.role == UserRole.CLIENT:
            return qs.filter(site__client__user=user)
        return qs.none()

    def get_serializer_class(self):
        if self.action == 'create':
            return EmergencyAlertCreateSerializer
        if self.action == 'respond':
            return EmergencyAlertRespondSerializer
        return EmergencyAlertReadSerializer

    def create(self, request, *args, **kwargs):
        guard = Guard.objects.select_related('user').filter(user=request.user).first()
        if guard is None or not guard.is_active:
            raise PermissionDenied('Active guard profile is required to submit an emergency alert.')

        serializer = self.get_serializer(data=request.data, context={'guard': guard, 'request': request})
        serializer.is_valid(raise_exception=True)
        alert = serializer.save()
        return success_response(
            data=EmergencyAlertReadSerializer(alert).data,
            message='Emergency alert submitted successfully',
            status_code=status.HTTP_201_CREATED,
        )

    def retrieve(self, request, *args, **kwargs):
        instance = self.get_object()
        return success_response(
            data=EmergencyAlertReadSerializer(instance).data,
            message='Emergency alert retrieved successfully',
        )

    def destroy(self, request, *args, **kwargs):
        raise MethodNotAllowed('DELETE', detail='Emergency alert history cannot be deleted.')

    @action(detail=True, methods=['post'], url_path='respond')
    def respond(self, request, pk=None):
        alert = self.get_object()
        serializer = EmergencyAlertRespondSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        target_status = serializer.validated_data['status']
        updated_alert = respond_and_notify(
            model_cls=EmergencyAlert,
            instance_pk=alert.id,
            admin_response=serializer.validated_data['admin_response'],
            target_status=target_status,
            resolved_status=EmergencyAlertStatus.RESOLVED,
            notification_type=NotificationType.EMERGENCY_ALERT,
            related_object_type='emergency_alert',
            notification_title=f'Emergency Alert #{alert.id} {target_status.title()}',
        )
        return success_response(
            data=EmergencyAlertReadSerializer(updated_alert).data,
            message='Response recorded and guard notified',
        )
