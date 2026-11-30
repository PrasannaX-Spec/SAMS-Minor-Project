from decimal import Decimal

from django.db import models
from django.db.models import Q


class EmergencyAlertStatus(models.TextChoices):
    PENDING = 'PENDING', 'Pending'
    ACKNOWLEDGED = 'ACKNOWLEDGED', 'Acknowledged'
    RESOLVED = 'RESOLVED', 'Resolved'


class EmergencyAlert(models.Model):
    """Unified Emergency Alert (combining Panic and SOS) submitted by a Guard."""

    guard = models.ForeignKey(
        'guards.Guard',
        on_delete=models.PROTECT,
        related_name='emergency_alerts',
    )
    site = models.ForeignKey(
        'sites.Site',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='emergency_alerts',
    )
    schedule = models.ForeignKey(
        'scheduling.DutySchedule',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='emergency_alerts',
    )
    description = models.TextField(null=True, blank=True)
    latitude = models.DecimalField(max_digits=10, decimal_places=7, null=True, blank=True)
    longitude = models.DecimalField(max_digits=10, decimal_places=7, null=True, blank=True)
    alert_timestamp = models.DateTimeField(auto_now_add=True)
    status = models.CharField(
        max_length=20,
        choices=EmergencyAlertStatus.choices,
        default=EmergencyAlertStatus.PENDING,
    )
    admin_response = models.TextField(null=True, blank=True)
    response_timestamp = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'emergency_emergencyalert'
        ordering = ['-alert_timestamp']
        indexes = [
            models.Index(fields=['guard'], name='idx_emg_guard'),
            models.Index(fields=['site'], name='idx_emg_site'),
            models.Index(fields=['status'], name='idx_emg_status'),
            models.Index(fields=['alert_timestamp'], name='idx_emg_timestamp'),
        ]
        constraints = [
            models.CheckConstraint(
                condition=Q(status__in=EmergencyAlertStatus.values),
                name='chk_alert_status',
            ),
            models.CheckConstraint(
                condition=Q(latitude__isnull=True)
                | (Q(latitude__gte=Decimal('-90')) & Q(latitude__lte=Decimal('90'))),
                name='chk_alert_latitude',
            ),
            models.CheckConstraint(
                condition=Q(longitude__isnull=True)
                | (Q(longitude__gte=Decimal('-180')) & Q(longitude__lte=Decimal('180'))),
                name='chk_alert_longitude',
            ),
        ]

    def __str__(self):
        return f'EmergencyAlert #{self.pk} by {self.guard.full_name} ({self.status})'
