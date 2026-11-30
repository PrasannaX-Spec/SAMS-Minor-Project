from django.conf import settings
from django.db import models


class Guard(models.Model):
    """Security guard profile linked 1:1 with a GUARD user account."""

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name='guard_profile',
    )
    full_name = models.CharField(max_length=255)
    phone_number = models.CharField(max_length=20)
    address = models.TextField(null=True, blank=True)
    emergency_contact_name = models.CharField(max_length=255, null=True, blank=True)
    emergency_contact_phone = models.CharField(max_length=20, null=True, blank=True)
    date_of_birth = models.DateField(null=True, blank=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'guards_guard'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['is_active'], name='idx_guards_guard_active'),
            models.Index(fields=['full_name'], name='idx_guards_guard_fullname'),
        ]

    def __str__(self):
        return f'{self.full_name} ({"Active" if self.is_active else "Inactive"})'
