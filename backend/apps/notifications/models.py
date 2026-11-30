from django.conf import settings
from django.db import models
from django.db.models import Q


class NotificationType(models.TextChoices):
    EMERGENCY_ALERT = 'EMERGENCY_ALERT', 'Emergency Alert'
    INCIDENT = 'INCIDENT', 'Incident'
    REQUEST = 'REQUEST', 'Request'
    SCHEDULE = 'SCHEDULE', 'Schedule'
    GENERAL = 'GENERAL', 'General'


class Notification(models.Model):
    """Persistent in-app notification delivered to a user (primarily Guards on Admin response)."""

    recipient = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='notifications',
    )
    title = models.CharField(max_length=255)
    message = models.TextField()
    notification_type = models.CharField(
        max_length=30,
        choices=NotificationType.choices,
        default=NotificationType.GENERAL,
    )
    related_object_type = models.CharField(max_length=50, null=True, blank=True)
    related_object_id = models.BigIntegerField(null=True, blank=True)
    is_read = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'notifications_notification'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['recipient'], name='idx_notif_recipient'),
            models.Index(fields=['is_read'], name='idx_notif_is_read'),
            models.Index(fields=['notification_type'], name='idx_notif_type'),
            models.Index(fields=['recipient', 'is_read'], name='idx_notif_recipient_read'),
            models.Index(fields=['recipient', '-created_at'], name='idx_notif_recipient_created'),
        ]
        constraints = [
            models.CheckConstraint(
                condition=Q(notification_type__in=NotificationType.values),
                name='chk_notification_type',
            ),
        ]

    def __str__(self):
        return f'Notification #{self.pk} -> {self.recipient.username} ({self.notification_type})'
