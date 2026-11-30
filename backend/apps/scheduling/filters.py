import django_filters

from apps.scheduling.models import DutySchedule


class DutyScheduleFilter(django_filters.FilterSet):
    date_from = django_filters.DateFilter(field_name='duty_date', lookup_expr='gte')
    date_to = django_filters.DateFilter(field_name='duty_date', lookup_expr='lte')

    class Meta:
        model = DutySchedule
        fields = ['guard', 'client', 'site', 'duty_date', 'status', 'date_from', 'date_to']
