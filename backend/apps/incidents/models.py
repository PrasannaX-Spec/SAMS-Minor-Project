from django.db import models
from django.db.models import Q


class IncidentStatus(models.TextChoices):
    SUBMITTED = 'SUBMITTED', 'Submitted'
    RESPONDED = 'RESPONDED', 'Responded'
    RESOLVED = 'RESOLVED', 'Resolved'


class Incident(models.Model):
    """Incident report submitted by a Guard and reviewed/responded to by Admin."""

    guard = models.ForeignKey(
        'guards.Guard',
        on_delete=models.PROTECT,
        related_name='incidents',
    )
    site = models.ForeignKey(
        'sites.Site',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='incidents',
    )
    schedule = models.ForeignKey(
        'scheduling.DutySchedule',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='incidents',
    )
    title = models.CharField(max_length=255)
    description = models.TextField()
    incident_timestamp = models.DateTimeField(auto_now_add=True)
    status = models.CharField(
        max_length=20,
        choices=IncidentStatus.choices,
        default=IncidentStatus.SUBMITTED,
    )
    admin_response = models.TextField(null=True, blank=True)
    response_timestamp = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'incidents_incident'
        ordering = ['-incident_timestamp']
        indexes = [
            models.Index(fields=['guard'], name='idx_inc_guard'),
            models.Index(fields=['site'], name='idx_inc_site'),
            models.Index(fields=['status'], name='idx_inc_status'),
            models.Index(fields=['incident_timestamp'], name='idx_inc_timestamp'),
        ]
        constraints = [
            models.CheckConstraint(
                condition=Q(status__in=IncidentStatus.values),
                name='chk_incident_status',
            ),
        ]

    def __str__(self):
        return f'Incident #{self.pk}: {self.title} ({self.status})'
