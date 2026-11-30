import django_filters

from apps.incidents.models import Incident


class IncidentFilter(django_filters.FilterSet):
    date_from = django_filters.DateFilter(field_name='incident_timestamp', lookup_expr='date__gte')
    date_to = django_filters.DateFilter(field_name='incident_timestamp', lookup_expr='date__lte')
    client = django_filters.NumberFilter(field_name='site__client_id')

    class Meta:
        model = Incident
        fields = ['guard', 'site', 'client', 'schedule', 'status', 'date_from', 'date_to']
