from rest_framework import serializers

from apps.notifications.services import resolve_guard_site_and_schedule
from apps.requests.models import Request, RequestStatus


class RequestReadSerializer(serializers.ModelSerializer):
    """Read serializer for Guard Request records."""

    guard_name = serializers.CharField(source='guard.full_name', read_only=True)
    site_name = serializers.CharField(source='site.site_name', read_only=True, default=None)
    client_id = serializers.IntegerField(source='site.client_id', read_only=True, default=None)
    client_name = serializers.CharField(source='site.client.company_name', read_only=True, default=None)

    class Meta:
        model = Request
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
            'request_timestamp',
            'status',
            'admin_response',
            'response_timestamp',
            'created_at',
            'updated_at',
        ]
        read_only_fields = fields


class RequestCreateSerializer(serializers.ModelSerializer):
    """Create serializer for Guard request submission."""

    class Meta:
        model = Request
        fields = ['site', 'schedule', 'title', 'description']

    def validate_title(self, value):
        cleaned = value.strip()
        if not cleaned:
            raise serializers.ValidationError('Request title cannot be blank.')
        return cleaned

    def validate_description(self, value):
        cleaned = value.strip()
        if not cleaned:
            raise serializers.ValidationError('Request description cannot be blank.')
        return cleaned

    def validate(self, attrs):
        guard = self.context['guard']
        resolved_site, resolved_schedule = resolve_guard_site_and_schedule(
            guard,
            site=attrs.get('site'),
            schedule=attrs.get('schedule'),
        )
        attrs['site'] = resolved_site
        attrs['schedule'] = resolved_schedule
        return attrs

    def create(self, validated_data):
        return Request.objects.create(
            guard=self.context['guard'],
            status=RequestStatus.SUBMITTED,
            **validated_data,
        )


class RequestRespondSerializer(serializers.Serializer):
    """Admin response serializer for Guard Request records."""

    admin_response = serializers.CharField(trim_whitespace=True, allow_blank=False)
    status = serializers.ChoiceField(
        choices=[RequestStatus.RESPONDED, RequestStatus.RESOLVED],
        default=RequestStatus.RESPONDED,
    )
