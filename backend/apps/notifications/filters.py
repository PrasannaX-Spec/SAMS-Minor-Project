import django_filters

from apps.notifications.models import Notification


class NotificationFilter(django_filters.FilterSet):
    date_from = django_filters.DateFilter(field_name='created_at', lookup_expr='date__gte')
    date_to = django_filters.DateFilter(field_name='created_at', lookup_expr='date__lte')

    class Meta:
        model = Notification
        fields = ['is_read', 'notification_type', 'related_object_type', 'date_from', 'date_to']
