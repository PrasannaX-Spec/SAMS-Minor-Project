import django_filters

from apps.attendance.models import Attendance


class AttendanceFilter(django_filters.FilterSet):
    date_from = django_filters.DateFilter(field_name='schedule__duty_date', lookup_expr='gte')
    date_to = django_filters.DateFilter(field_name='schedule__duty_date', lookup_expr='lte')
    duty_date = django_filters.DateFilter(field_name='schedule__duty_date')
    site = django_filters.NumberFilter(field_name='schedule__site_id')
    client = django_filters.NumberFilter(field_name='schedule__client_id')

    class Meta:
        model = Attendance
        fields = ['guard', 'schedule', 'status', 'site', 'client', 'duty_date', 'date_from', 'date_to']
