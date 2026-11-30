from apps.incidents.filters import IncidentFilter
from apps.incidents.models import Incident, IncidentStatus
from apps.incidents.serializers import (
    IncidentCreateSerializer,
    IncidentReadSerializer,
    IncidentRespondSerializer,
)
from apps.notifications.base_views import BaseOperationalReportViewSet
from apps.notifications.models import NotificationType


class IncidentViewSet(BaseOperationalReportViewSet):
    """Incident Management API viewset."""

    queryset = Incident.objects.select_related(
        'guard',
        'guard__user',
        'site',
        'site__client',
        'schedule',
    ).all()
    filterset_class = IncidentFilter
    search_fields = ['title', 'description', 'guard__full_name', 'site__site_name', 'admin_response']
    ordering_fields = ['id', 'incident_timestamp', 'status', 'created_at']

    create_serializer_class = IncidentCreateSerializer
    read_serializer_class = IncidentReadSerializer
    respond_serializer_class = IncidentRespondSerializer
    resource_label = 'Incident'
    notification_type = NotificationType.INCIDENT
    related_object_type = 'incident'
    resolved_status = IncidentStatus.RESOLVED
