from django.db import transaction
from django.utils import timezone
from rest_framework.exceptions import ValidationError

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
