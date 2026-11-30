from rest_framework import serializers

from apps.attendance.models import Attendance


class AttendanceReadSerializer(serializers.ModelSerializer):
    """Read-only serializer exposing attendance details, schedule metadata, and duration."""

    guard_name = serializers.CharField(source='guard.full_name', read_only=True)
    site_id = serializers.IntegerField(source='schedule.site_id', read_only=True)
    site_name = serializers.CharField(source='schedule.site.site_name', read_only=True)
    client_id = serializers.IntegerField(source='schedule.client_id', read_only=True)
    client_name = serializers.CharField(source='schedule.client.company_name', read_only=True)
    duty_date = serializers.DateField(source='schedule.duty_date', read_only=True)
    scheduled_start_time = serializers.TimeField(source='schedule.start_time', read_only=True)
    scheduled_end_time = serializers.TimeField(source='schedule.end_time', read_only=True)
    working_duration_minutes = serializers.SerializerMethodField()

    class Meta:
        model = Attendance
        fields = [
            'id',
            'guard',
            'guard_name',
            'schedule',
            'client_id',
            'client_name',
            'site_id',
            'site_name',
            'duty_date',
            'scheduled_start_time',
            'scheduled_end_time',
            'check_in_time',
            'check_out_time',
            'check_in_latitude',
            'check_in_longitude',
            'check_out_latitude',
            'check_out_longitude',
            'status',
            'working_duration',
            'working_duration_minutes',
            'created_at',
        ]
        read_only_fields = fields

    def get_working_duration_minutes(self, obj) -> float | None:
        if obj.working_duration is None:
            return None
        return round(obj.working_duration.total_seconds() / 60.0, 2)


class CheckInRequestSerializer(serializers.Serializer):
    """Input serializer for Guard check-in (ignores any client-submitted timestamps)."""

    schedule_id = serializers.IntegerField(required=False)
    schedule = serializers.IntegerField(required=False)
    latitude = serializers.DecimalField(max_digits=10, decimal_places=7)
    longitude = serializers.DecimalField(max_digits=10, decimal_places=7)

    def validate(self, attrs):
        resolved_schedule_id = attrs.get('schedule_id') or attrs.get('schedule')
        if not resolved_schedule_id:
            raise serializers.ValidationError({'schedule_id': 'schedule_id is required.'})
        attrs['resolved_schedule_id'] = resolved_schedule_id
        return attrs


class CheckOutRequestSerializer(serializers.Serializer):
    """Input serializer for Guard check-out (ignores any client-submitted timestamps)."""

    schedule_id = serializers.IntegerField(required=False, allow_null=True)
    attendance_id = serializers.IntegerField(required=False, allow_null=True)
    latitude = serializers.DecimalField(max_digits=10, decimal_places=7)
    longitude = serializers.DecimalField(max_digits=10, decimal_places=7)
