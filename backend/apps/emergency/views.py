from apps.emergency.filters import EmergencyAlertFilter
from apps.emergency.models import EmergencyAlert, EmergencyAlertStatus
from apps.emergency.serializers import (
    EmergencyAlertCreateSerializer,
    EmergencyAlertReadSerializer,
    EmergencyAlertRespondSerializer,
)
from apps.notifications.base_views import BaseOperationalReportViewSet
from apps.notifications.models import NotificationType


class EmergencyAlertViewSet(BaseOperationalReportViewSet):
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

    create_serializer_class = EmergencyAlertCreateSerializer
    read_serializer_class = EmergencyAlertReadSerializer
    respond_serializer_class = EmergencyAlertRespondSerializer
    resource_label = 'Emergency alert'
    notification_type = NotificationType.EMERGENCY_ALERT
    related_object_type = 'emergency_alert'
    resolved_status = EmergencyAlertStatus.RESOLVED
