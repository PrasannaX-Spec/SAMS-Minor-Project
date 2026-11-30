from django.core.exceptions import ValidationError
from django.db import models
from django.db.models import F, Q


class ScheduleStatus(models.TextChoices):
    SCHEDULED = 'SCHEDULED', 'Scheduled'
    COMPLETED = 'COMPLETED', 'Completed'
    CANCELLED = 'CANCELLED', 'Cancelled'


class DutySchedule(models.Model):
    """Assigns an active guard to a client's active site for a non-overlapping time slot."""

    guard = models.ForeignKey(
        'guards.Guard',
        on_delete=models.PROTECT,
        related_name='duty_schedules',
    )
    client = models.ForeignKey(
        'clients.Client',
        on_delete=models.PROTECT,
        related_name='duty_schedules',
    )
    site = models.ForeignKey(
        'sites.Site',
        on_delete=models.PROTECT,
        related_name='duty_schedules',
    )
    duty_date = models.DateField()
    start_time = models.TimeField()
    end_time = models.TimeField()
    status = models.CharField(
        max_length=20,
        choices=ScheduleStatus.choices,
        default=ScheduleStatus.SCHEDULED,
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'scheduling_dutyschedule'
        ordering = ['-duty_date', 'start_time']
        indexes = [
            models.Index(fields=['guard'], name='idx_sched_guard'),
            models.Index(fields=['client'], name='idx_sched_client'),
            models.Index(fields=['site'], name='idx_sched_site'),
            models.Index(fields=['duty_date'], name='idx_sched_duty_date'),
            models.Index(fields=['status'], name='idx_sched_status'),
            models.Index(fields=['guard', 'duty_date'], name='idx_sched_guard_date'),
            models.Index(fields=['site', 'duty_date'], name='idx_sched_site_date'),
        ]
        constraints = [
            models.CheckConstraint(
                condition=Q(end_time__gt=F('start_time')),
                name='chk_schedule_end_after_start',
            ),
            models.CheckConstraint(
                condition=Q(status__in=ScheduleStatus.values),
                name='chk_schedule_status',
            ),
        ]

    def clean(self):
        errors = {}

        if self.start_time and self.end_time and self.end_time <= self.start_time:
            errors['end_time'] = 'End time must be after start time.'

        if self.site_id and self.client_id and self.site.client_id != self.client_id:
            errors['site'] = 'Selected site does not belong to the selected client.'

        if self.status != ScheduleStatus.CANCELLED:
            if self.guard_id and (not self.guard.is_active or not self.guard.user.is_active):
                errors['guard'] = 'Cannot schedule an inactive guard.'
            if self.client_id and (not self.client.is_active or not self.client.user.is_active):
                errors['client'] = 'Cannot schedule for an inactive client.'
            if self.site_id and not self.site.is_active:
                errors['site'] = 'Cannot schedule at an inactive site.'

            if self.guard_id and self.duty_date and self.start_time and self.end_time:
                overlapping = DutySchedule.objects.filter(
                    guard_id=self.guard_id,
                    duty_date=self.duty_date,
                    start_time__lt=self.end_time,
                    end_time__gt=self.start_time,
                ).exclude(status=ScheduleStatus.CANCELLED)
                if self.pk:
                    overlapping = overlapping.exclude(pk=self.pk)
                if overlapping.exists():
                    errors['non_field_errors'] = 'Guard already has an overlapping duty schedule on this date.'

        if errors:
            raise ValidationError(errors)

    def __str__(self):
        return f'Duty #{self.pk}: {self.guard.full_name} @ {self.site.site_name} on {self.duty_date}'
