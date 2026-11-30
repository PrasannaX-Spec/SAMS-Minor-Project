from django.conf import settings
from django.db import models


class Client(models.Model):
    """Client organization profile linked 1:1 with a CLIENT user account."""

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name='client_profile',
    )
    company_name = models.CharField(max_length=255)
    contact_person = models.CharField(max_length=255, null=True, blank=True)
    contact_phone = models.CharField(max_length=20, null=True, blank=True)
    contact_email = models.EmailField(max_length=254, null=True, blank=True)
    address = models.TextField(null=True, blank=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'clients_client'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['is_active'], name='idx_clients_client_active'),
            models.Index(fields=['company_name'], name='idx_clients_client_company'),
        ]

    def __str__(self):
        return f'{self.company_name} ({"Active" if self.is_active else "Inactive"})'
