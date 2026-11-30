from django.db import transaction
from rest_framework import serializers

from apps.guards.models import Guard
from apps.scheduling.models import DutySchedule, ScheduleStatus
from apps.scheduling.services import schedule_has_attendance


class DutyScheduleReadSerializer(serializers.ModelSerializer):
    """Read serializer exposing schedule details and friendly related labels."""

    guard_name = serializers.CharField(source='guard.full_name', read_only=True)
    client_name = serializers.CharField(source='client.company_name', read_only=True)
    site_name = serializers.CharField(source='site.site_name', read_only=True)
    site_address = serializers.CharField(source='site.address', read_only=True)

    class Meta:
        model = DutySchedule
        fields = [
            'id',
            'guard',
            'guard_name',
            'client',
            'client_name',
            'site',
            'site_name',
            'site_address',
            'duty_date',
            'start_time',
            'end_time',
            'status',
            'created_at',
            'updated_at',
        ]
        read_only_fields = fields


class DutyScheduleWriteSerializer(serializers.ModelSerializer):
    """
    Admin serializer for creating and updating DutySchedules with strict domain validation:
    - end_time > start_time
    - site belongs to client
    - guard, client, and site are active
    - no overlapping non-cancelled duties for the same guard (transactionally locked)
    - modifications blocked if schedule is cancelled, completed, or already has attendance
    """

    class Meta:
        model = DutySchedule
        fields = [
            'guard',
            'client',
            'site',
            'duty_date',
            'start_time',
            'end_time',
            'status',
        ]
        extra_kwargs = {
            'status': {'required': False},
        }

    def validate(self, attrs):
        instance = self.instance

        if instance is not None:
            if instance.status == ScheduleStatus.CANCELLED:
                raise serializers.ValidationError('Cancelled duty schedules cannot be modified.')
            if instance.status == ScheduleStatus.COMPLETED:
                raise serializers.ValidationError('Completed duty schedules cannot be modified.')
            if schedule_has_attendance(instance):
                raise serializers.ValidationError(
                    'Cannot modify a duty schedule that already has attendance records.'
                )

        guard = attrs.get('guard', getattr(instance, 'guard', None))
        client = attrs.get('client', getattr(instance, 'client', None))
        site = attrs.get('site', getattr(instance, 'site', None))
        duty_date = attrs.get('duty_date', getattr(instance, 'duty_date', None))
        start_time = attrs.get('start_time', getattr(instance, 'start_time', None))
        end_time = attrs.get('end_time', getattr(instance, 'end_time', None))
        target_status = attrs.get('status', getattr(instance, 'status', ScheduleStatus.SCHEDULED))

        if instance is None and target_status == ScheduleStatus.CANCELLED:
            raise serializers.ValidationError({'status': 'Cannot create a new schedule directly as CANCELLED.'})

        if start_time and end_time and end_time <= start_time:
            raise serializers.ValidationError({'end_time': 'End time must be strictly after start time.'})

        if site and client and site.client_id != client.id:
            raise serializers.ValidationError({'site': 'Selected site does not belong to the selected client.'})

        if target_status != ScheduleStatus.CANCELLED:
            if guard and (not guard.is_active or not guard.user.is_active):
                raise serializers.ValidationError({'guard': 'Cannot schedule an inactive guard.'})
            if client and (not client.is_active or not client.user.is_active):
                raise serializers.ValidationError({'client': 'Cannot schedule for an inactive client.'})
            if site and not site.is_active:
                raise serializers.ValidationError({'site': 'Cannot schedule at an inactive site.'})

            if guard and duty_date and start_time and end_time:
                overlap_qs = DutySchedule.objects.filter(
                    guard=guard,
                    duty_date=duty_date,
                    start_time__lt=end_time,
                    end_time__gt=start_time,
                ).exclude(status=ScheduleStatus.CANCELLED)
                if instance is not None:
                    overlap_qs = overlap_qs.exclude(pk=instance.pk)
                if overlap_qs.exists():
                    raise serializers.ValidationError(
                        'Guard already has an overlapping duty schedule on this date.'
                    )

        return attrs

    @transaction.atomic
    def create(self, validated_data):
        guard = Guard.objects.select_for_update().get(pk=validated_data['guard'].pk)
        # Re-check overlap under guard row lock to prevent concurrent race conditions
        overlap_exists = DutySchedule.objects.filter(
            guard=guard,
            duty_date=validated_data['duty_date'],
            start_time__lt=validated_data['end_time'],
            end_time__gt=validated_data['start_time'],
        ).exclude(status=ScheduleStatus.CANCELLED).exists()
        if overlap_exists:
            raise serializers.ValidationError('Guard already has an overlapping duty schedule on this date.')

        validated_data.setdefault('status', ScheduleStatus.SCHEDULED)
        schedule = DutySchedule(**validated_data)
        schedule.full_clean()
        schedule.save()
        return schedule

    @transaction.atomic
    def update(self, instance, validated_data):
        target_guard = validated_data.get('guard', instance.guard)
        Guard.objects.select_for_update().get(pk=target_guard.pk)

        for attr, value in validated_data.items():
            setattr(instance, attr, value)

        if instance.status != ScheduleStatus.CANCELLED:
            overlap_exists = DutySchedule.objects.filter(
                guard=instance.guard,
                duty_date=instance.duty_date,
                start_time__lt=instance.end_time,
                end_time__gt=instance.start_time,
            ).exclude(status=ScheduleStatus.CANCELLED).exclude(pk=instance.pk).exists()
            if overlap_exists:
                raise serializers.ValidationError('Guard already has an overlapping duty schedule on this date.')

        instance.full_clean()
        instance.save()
        return instance
