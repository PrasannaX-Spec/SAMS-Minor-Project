from apps.notifications.base_views import BaseOperationalReportViewSet
from apps.notifications.models import NotificationType
from apps.requests.filters import RequestFilter
from apps.requests.models import Request, RequestStatus
from apps.requests.serializers import (
    RequestCreateSerializer,
    RequestReadSerializer,
    RequestRespondSerializer,
)


class RequestViewSet(BaseOperationalReportViewSet):
    """Guard Request Management API viewset."""

    queryset = Request.objects.select_related(
        'guard',
        'guard__user',
        'site',
        'site__client',
        'schedule',
    ).all()
    filterset_class = RequestFilter
    search_fields = ['title', 'description', 'guard__full_name', 'site__site_name', 'admin_response']
    ordering_fields = ['id', 'request_timestamp', 'status', 'created_at']

    create_serializer_class = RequestCreateSerializer
    read_serializer_class = RequestReadSerializer
    respond_serializer_class = RequestRespondSerializer
    resource_label = 'Request'
    notification_type = NotificationType.REQUEST
    related_object_type = 'request'
    resolved_status = RequestStatus.RESOLVED
