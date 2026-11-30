from rest_framework import mixins, status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import MethodNotAllowed

from apps.core.permissions import IsActiveAuthenticated
from apps.core.responses import success_response
from apps.notifications.filters import NotificationFilter
from apps.notifications.models import Notification
from apps.notifications.serializers import NotificationSerializer


class NotificationViewSet(
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    viewsets.GenericViewSet,
):
    """
    Persistent in-app notifications scoped strictly to the authenticated recipient.
    - GUARD / ADMIN / CLIENT: view own notifications, unread count, and mark read.
    - Creation and deletion via public API are disabled (system-generated only).
    """

    serializer_class = NotificationSerializer
    permission_classes = [IsActiveAuthenticated]
    filterset_class = NotificationFilter
    ordering_fields = ['created_at', 'is_read']
    http_method_names = ['get', 'patch', 'post', 'head', 'options']

    def get_queryset(self):
        if getattr(self, 'swagger_fake_view', False):
            return Notification.objects.none()
        return Notification.objects.select_related('recipient').filter(recipient=self.request.user)

    def retrieve(self, request, *args, **kwargs):
        instance = self.get_object()
        return success_response(
            data=self.get_serializer(instance).data,
            message='Notification retrieved successfully',
        )

    def create(self, request, *args, **kwargs):
        raise MethodNotAllowed('POST', detail='Notifications are system-generated and cannot be created manually.')

    def destroy(self, request, *args, **kwargs):
        raise MethodNotAllowed('DELETE', detail='Notifications cannot be deleted.')

    @action(detail=True, methods=['patch'], url_path='read')
    def mark_read(self, request, pk=None):
        notification = self.get_object()
        if not notification.is_read:
            notification.is_read = True
            notification.save(update_fields=['is_read'])
        return success_response(
            data=self.get_serializer(notification).data,
            message='Notification marked as read',
            status_code=status.HTTP_200_OK,
        )

    @action(detail=False, methods=['post'], url_path='mark-all-read')
    def mark_all_read(self, request):
        updated_count = self.get_queryset().filter(is_read=False).update(is_read=True)
        return success_response(
            data={'marked_read_count': updated_count},
            message='All notifications marked as read',
        )

    @action(detail=False, methods=['get'], url_path='unread-count')
    def unread_count(self, request):
        count = self.get_queryset().filter(is_read=False).count()
        return success_response(
            data={'unread_count': count},
            message='Unread notification count retrieved successfully',
        )
