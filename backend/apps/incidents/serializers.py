from rest_framework import serializers

from apps.incidents.models import Incident, IncidentStatus
from apps.notifications.services import validate_guard_active_duty_and_geofence


class IncidentReadSerializer(serializers.ModelSerializer):
    """Read serializer for Incident records."""

    guard_name = serializers.CharField(source='guard.full_name', read_only=True)
    site_name = serializers.CharField(source='site.site_name', read_only=True, default=None)
    client_id = serializers.IntegerField(source='site.client_id', read_only=True, default=None)
    client_name = serializers.CharField(source='site.client.company_name', read_only=True, default=None)

    class Meta:
        model = Incident
        fields = [
            'id',
            'guard',
            'guard_name',
            'site',
            'site_name',
            'client_id',
            'client_name',
            'schedule',
            'title',
            'description',
            'incident_timestamp',
            'status',
            'admin_response',
            'response_timestamp',
            'created_at',
            'updated_at',
        ]
        read_only_fields = fields


class IncidentCreateSerializer(serializers.ModelSerializer):
    """Create serializer for Guard incident submission with active duty & GPS geofence validation."""

    latitude = serializers.DecimalField(max_digits=18, decimal_places=15, write_only=True)
    longitude = serializers.DecimalField(max_digits=18, decimal_places=15, write_only=True)

    class Meta:
        model = Incident
        fields = ['site', 'schedule', 'title', 'description', 'latitude', 'longitude']

    def validate_title(self, value):
        cleaned = value.strip()
        if not cleaned:
            raise serializers.ValidationError('Incident title cannot be blank.')
        return cleaned

    def validate_description(self, value):
        cleaned = value.strip()
        if not cleaned:
            raise serializers.ValidationError('Incident description cannot be blank.')
        return cleaned

    def validate(self, attrs):
        guard = self.context['guard']
        lat = attrs.pop('latitude', None)
        lon = attrs.pop('longitude', None)
        resolved_site, resolved_schedule, _, _ = validate_guard_active_duty_and_geofence(
            guard,
            latitude=lat,
            longitude=lon,
            site=attrs.get('site'),
            schedule=attrs.get('schedule'),
        )
        attrs['site'] = resolved_site
        attrs['schedule'] = resolved_schedule
        return attrs

    def create(self, validated_data):
        return Incident.objects.create(
            guard=self.context['guard'],
            status=IncidentStatus.SUBMITTED,
            **validated_data,
        )


class IncidentRespondSerializer(serializers.Serializer):
    """Admin response serializer for Incident records."""

    admin_response = serializers.CharField(trim_whitespace=True, allow_blank=False)
    status = serializers.ChoiceField(
        choices=[IncidentStatus.RESPONDED, IncidentStatus.RESOLVED],
        default=IncidentStatus.RESPONDED,
    )
