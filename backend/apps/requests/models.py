from django.db import models
from django.db.models import Q


class RequestStatus(models.TextChoices):
    SUBMITTED = 'SUBMITTED', 'Submitted'
    RESPONDED = 'RESPONDED', 'Responded'
    RESOLVED = 'RESOLVED', 'Resolved'


class Request(models.Model):
    """Guard request (e.g., leave, shift change, equipment) reviewed and responded to by Admin."""

    guard = models.ForeignKey(
        'guards.Guard',
        on_delete=models.PROTECT,
        related_name='requests',
    )
    site = models.ForeignKey(
        'sites.Site',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='requests',
    )
    schedule = models.ForeignKey(
        'scheduling.DutySchedule',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='requests',
    )
    title = models.CharField(max_length=255)
    description = models.TextField()
    request_timestamp = models.DateTimeField(auto_now_add=True)
    status = models.CharField(
        max_length=20,
        choices=RequestStatus.choices,
        default=RequestStatus.SUBMITTED,
    )
    admin_response = models.TextField(null=True, blank=True)
    response_timestamp = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'requests_request'
        ordering = ['-request_timestamp']
        indexes = [
            models.Index(fields=['guard'], name='idx_req_guard'),
            models.Index(fields=['site'], name='idx_req_site'),
            models.Index(fields=['status'], name='idx_req_status'),
            models.Index(fields=['request_timestamp'], name='idx_req_timestamp'),
        ]
        constraints = [
            models.CheckConstraint(
                condition=Q(status__in=RequestStatus.values),
                name='chk_request_status',
            ),
        ]

    def __str__(self):
        return f'Request #{self.pk}: {self.title} ({self.status})'
