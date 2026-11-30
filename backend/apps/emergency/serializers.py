from rest_framework import serializers

from apps.attendance.services import validate_coordinates
from apps.emergency.models import EmergencyAlert, EmergencyAlertStatus
from apps.notifications.services import resolve_guard_site_and_schedule


class EmergencyAlertReadSerializer(serializers.ModelSerializer):
    """Read serializer for Emergency Alerts across Admin, Client, and Guard views."""

    guard_name = serializers.CharField(source='guard.full_name', read_only=True)
    guard_phone = serializers.CharField(source='guard.phone_number', read_only=True)
    site_name = serializers.CharField(source='site.site_name', read_only=True, default=None)
    client_id = serializers.IntegerField(source='site.client_id', read_only=True, default=None)
    client_name = serializers.CharField(source='site.client.company_name', read_only=True, default=None)

    class Meta:
        model = EmergencyAlert
        fields = [
            'id',
            'guard',
            'guard_name',
            'guard_phone',
            'site',
            'site_name',
            'client_id',
            'client_name',
            'schedule',
            'description',
            'latitude',
            'longitude',
            'alert_timestamp',
            'status',
            'admin_response',
            'response_timestamp',
            'created_at',
            'updated_at',
        ]
        read_only_fields = fields


class EmergencyAlertCreateSerializer(serializers.ModelSerializer):
    """Create serializer for Guard emergency alert submission."""

    class Meta:
        model = EmergencyAlert
        fields = ['site', 'schedule', 'description', 'latitude', 'longitude']

    def validate(self, attrs):
        guard = self.context['guard']
        lat = attrs.get('latitude')
        lon = attrs.get('longitude')
        if (lat is not None and lon is None) or (lon is not None and lat is None):
            raise serializers.ValidationError({'coordinates': 'Provide both latitude and longitude together.'})
        if lat is not None and lon is not None:
            lat_dec, lon_dec = validate_coordinates(lat, lon)
            attrs['latitude'] = lat_dec
            attrs['longitude'] = lon_dec

        resolved_site, resolved_schedule = resolve_guard_site_and_schedule(
            guard,
            site=attrs.get('site'),
            schedule=attrs.get('schedule'),
        )
        attrs['site'] = resolved_site
        attrs['schedule'] = resolved_schedule
        return attrs

    def create(self, validated_data):
        return EmergencyAlert.objects.create(
            guard=self.context['guard'],
            status=EmergencyAlertStatus.PENDING,
            **validated_data,
        )


class EmergencyAlertRespondSerializer(serializers.Serializer):
    """Admin response serializer for Emergency Alerts."""

    admin_response = serializers.CharField(trim_whitespace=True, allow_blank=False)
    status = serializers.ChoiceField(
        choices=[EmergencyAlertStatus.ACKNOWLEDGED, EmergencyAlertStatus.RESOLVED],
        default=EmergencyAlertStatus.ACKNOWLEDGED,
    )
