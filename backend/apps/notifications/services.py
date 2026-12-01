from datetime import timedelta

from django.db import transaction
from django.utils import timezone
from rest_framework.exceptions import PermissionDenied, ValidationError

from apps.attendance.services import (
    _schedule_window,
    get_early_checkin_minutes,
    validate_coordinates,
    verify_site_geofence,
)
from apps.notifications.models import Notification, NotificationType
from apps.scheduling.models import DutySchedule, ScheduleStatus


def create_notification(
    *,
    recipient,
    title: str,
    message: str,
    notification_type: str = NotificationType.GENERAL,
    related_object_type: str | None = None,
    related_object_id: int | None = None,
) -> Notification:
    """Persist a notification record for the target user."""
    return Notification.objects.create(
        recipient=recipient,
        title=title,
        message=message,
        notification_type=notification_type,
        related_object_type=related_object_type,
        related_object_id=related_object_id,
    )


def resolve_guard_site_and_schedule(guard, *, site=None, schedule=None):
    """
    Validate and auto-link site/schedule context for a Guard-submitted operational report.

    - If a schedule is provided, it must belong to the submitting guard and not be cancelled.
    - If both schedule and site are provided, site must match schedule.site.
    - If schedule is provided without site, site is populated from schedule.site.
    - If only site is provided, the guard must have a non-cancelled duty assignment at that site.
    - If neither is provided, best-effort link the guard's non-cancelled duty for today (if unique/latest).
    """
    if schedule is not None:
        if schedule.guard_id != guard.id:
            raise ValidationError({'schedule': 'Selected schedule does not belong to you.'})
        if schedule.status == ScheduleStatus.CANCELLED:
            raise ValidationError({'schedule': 'Cannot link a cancelled duty schedule.'})
        if site is not None and schedule.site_id != site.id:
            raise ValidationError({'site': 'Selected site does not match the selected duty schedule.'})
        if site is None:
            site = schedule.site
        return site, schedule

    if site is not None:
        has_assignment = DutySchedule.objects.filter(
            guard=guard,
            site=site,
        ).exclude(status=ScheduleStatus.CANCELLED).exists()
        if not has_assignment:
            raise ValidationError({'site': 'You do not have an assigned duty at the selected site.'})
        return site, None

    today = timezone.localdate()
    today_schedule = (
        DutySchedule.objects.select_related('site')
        .filter(guard=guard, duty_date=today)
        .exclude(status=ScheduleStatus.CANCELLED)
        .order_by('start_time')
        .first()
    )
    if today_schedule is not None:
        return today_schedule.site, today_schedule

    return None, None


def validate_guard_active_duty_and_geofence(guard, *, latitude, longitude, site=None, schedule=None):
    """
    Enforce active assigned duty (server time, non-cancelled, active site/client)
    and GPS geofence validation for Guard operational submissions.
    """
    if not guard.is_active or not guard.user.is_active:
        raise PermissionDenied('Active guard account is required.')

    lat_dec, lon_dec = validate_coordinates(latitude, longitude)

    now = timezone.now()
    local_today = timezone.localtime(now).date()
    early_window = timedelta(minutes=get_early_checkin_minutes())

    resolved_schedule = None

    if schedule is not None:
        if schedule.guard_id != guard.id:
            raise PermissionDenied('Selected duty schedule does not belong to you.')
        if schedule.status == ScheduleStatus.CANCELLED:
            raise ValidationError({'schedule': 'Cannot submit operational activity for a cancelled duty schedule.'})
        if schedule.status == ScheduleStatus.COMPLETED:
            raise ValidationError({'schedule': 'Cannot submit operational activity for a completed duty schedule.'})
        if not schedule.site.is_active or not schedule.client.is_active:
            raise ValidationError({'schedule': 'Assigned site or client is inactive.'})
        if site is not None and schedule.site_id != site.id:
            raise ValidationError({'site': 'Selected site does not match the selected duty schedule.'})
        if schedule.duty_date != local_today:
            raise ValidationError({'schedule': f'Duty schedule is for {schedule.duty_date}, not today ({local_today}).'})

        start_dt, end_dt = _schedule_window(schedule)
        if now < start_dt - early_window:
            raise ValidationError({'schedule': 'Duty shift has not started yet.'})
        if now > end_dt:
            raise ValidationError({'schedule': 'Duty shift has already ended.'})
        resolved_schedule = schedule
    else:
        qs = DutySchedule.objects.select_related('site', 'client').filter(
            guard=guard,
            duty_date=local_today,
            status=ScheduleStatus.SCHEDULED,
            site__is_active=True,
            client__is_active=True,
        )
        if site is not None:
            qs = qs.filter(site=site)

        for candidate in qs.order_by('start_time'):
            start_dt, end_dt = _schedule_window(candidate)
            if (start_dt - early_window) <= now <= end_dt:
                resolved_schedule = candidate
                break

        if resolved_schedule is None:
            if site is not None:
                raise ValidationError({'site': 'You do not have an active assigned duty at this site right now.'})
            raise ValidationError({'duty': 'You do not have an active assigned duty for the current date and time.'})

    geofence = verify_site_geofence(resolved_schedule.site, lat_dec, lon_dec)
    if not geofence.is_within_geofence:
        raise ValidationError(
            {
                'geofence': (
                    f'Outside assigned site geofence ({resolved_schedule.site.site_name}). '
                    f'Distance is {geofence.distance_meters}m, allowed radius is {geofence.allowed_radius_meters}m.'
                )
            }
        )

    return resolved_schedule.site, resolved_schedule, lat_dec, lon_dec


@transaction.atomic
def respond_and_notify(
    *,
    model_cls,
    instance_pk: int,
    admin_response: str,
    target_status: str,
    resolved_status: str,
    notification_type: str,
    related_object_type: str,
    notification_title: str,
):
    """
    Atomically update an operational record's Admin response & status and notify the Guard.
    """
    instance = (
        model_cls.objects.select_for_update(of=('self',))
        .select_related('guard', 'guard__user', 'site')
        .get(pk=instance_pk)
    )

    if instance.status == resolved_status and target_status != resolved_status:
        raise ValidationError({'status': 'Resolved records cannot be reverted to an earlier status.'})

    now = timezone.now()
    instance.admin_response = admin_response
    instance.status = target_status
    instance.response_timestamp = now
    instance.save(update_fields=['admin_response', 'status', 'response_timestamp', 'updated_at'])

    create_notification(
        recipient=instance.guard.user,
        title=notification_title,
        message=admin_response,
        notification_type=notification_type,
        related_object_type=related_object_type,
        related_object_id=instance.id,
    )
    return instance
