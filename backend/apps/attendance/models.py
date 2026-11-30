from decimal import Decimal

from django.db import models
from django.db.models import F, Q


class AttendanceStatus(models.TextChoices):
    PRESENT = 'PRESENT', 'Present'
    LATE = 'LATE', 'Late'
    ABSENT = 'ABSENT', 'Absent'


class Attendance(models.Model):
    """
    System-controlled guard attendance record.

    Created exclusively by Guard check-in or the automated absent-marking job,
    and completed exclusively by Guard check-out. Manual creation, arbitrary updates,
    and deletion are prohibited.
    """

    guard = models.ForeignKey(
        'guards.Guard',
        on_delete=models.PROTECT,
        related_name='attendance_records',
    )
    schedule = models.OneToOneField(
        'scheduling.DutySchedule',
        on_delete=models.PROTECT,
        related_name='attendance',
    )
    check_in_time = models.DateTimeField(null=True, blank=True)
    check_out_time = models.DateTimeField(null=True, blank=True)
    check_in_latitude = models.DecimalField(max_digits=10, decimal_places=7, null=True, blank=True)
    check_in_longitude = models.DecimalField(max_digits=10, decimal_places=7, null=True, blank=True)
    check_out_latitude = models.DecimalField(max_digits=10, decimal_places=7, null=True, blank=True)
    check_out_longitude = models.DecimalField(max_digits=10, decimal_places=7, null=True, blank=True)
    status = models.CharField(
        max_length=20,
        choices=AttendanceStatus.choices,
        default=AttendanceStatus.PRESENT,
    )
    working_duration = models.DurationField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'attendance_attendance'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['guard'], name='idx_att_guard'),
            models.Index(fields=['status'], name='idx_att_status'),
            models.Index(fields=['guard', 'check_in_time'], name='idx_att_guard_checkin'),
        ]
        constraints = [
            models.CheckConstraint(
                condition=Q(status__in=AttendanceStatus.values),
                name='chk_attendance_status',
            ),
            models.CheckConstraint(
                condition=Q(check_out_time__isnull=True) | Q(check_out_time__gt=F('check_in_time')),
                name='chk_attendance_checkout_after_checkin',
            ),
            models.CheckConstraint(
                condition=(
                    Q(
                        status=AttendanceStatus.ABSENT,
                        check_in_time__isnull=True,
                        check_in_latitude__isnull=True,
                        check_in_longitude__isnull=True,
                        check_out_time__isnull=True,
                        check_out_latitude__isnull=True,
                        check_out_longitude__isnull=True,
                        working_duration__isnull=True,
                    )
                    | Q(
                        status__in=[AttendanceStatus.PRESENT, AttendanceStatus.LATE],
                        check_in_time__isnull=False,
                        check_in_latitude__isnull=False,
                        check_in_longitude__isnull=False,
                    )
                ),
                name='chk_attendance_status_fields',
            ),
            models.CheckConstraint(
                condition=Q(check_in_latitude__isnull=True)
                | (Q(check_in_latitude__gte=Decimal('-90')) & Q(check_in_latitude__lte=Decimal('90'))),
                name='chk_att_checkin_lat',
            ),
            models.CheckConstraint(
                condition=Q(check_in_longitude__isnull=True)
                | (Q(check_in_longitude__gte=Decimal('-180')) & Q(check_in_longitude__lte=Decimal('180'))),
                name='chk_att_checkin_lon',
            ),
            models.CheckConstraint(
                condition=Q(check_out_latitude__isnull=True)
                | (Q(check_out_latitude__gte=Decimal('-90')) & Q(check_out_latitude__lte=Decimal('90'))),
                name='chk_att_checkout_lat',
            ),
            models.CheckConstraint(
                condition=Q(check_out_longitude__isnull=True)
                | (Q(check_out_longitude__gte=Decimal('-180')) & Q(check_out_longitude__lte=Decimal('180'))),
                name='chk_att_checkout_lon',
            ),
        ]

    def __str__(self):
        return f'Attendance #{self.pk}: {self.guard.full_name} ({self.status})'
