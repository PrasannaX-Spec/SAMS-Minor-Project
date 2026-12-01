from decimal import Decimal

from django.core.exceptions import ValidationError
from django.db import models
from django.db.models import Q


class Site(models.Model):
    """Physical client site with GPS coordinates and configurable geofence radius."""

    client = models.ForeignKey(
        'clients.Client',
        on_delete=models.PROTECT,
        related_name='sites',
    )
    site_name = models.CharField(max_length=255)
    address = models.TextField()
    latitude = models.DecimalField(max_digits=18, decimal_places=15)
    longitude = models.DecimalField(max_digits=18, decimal_places=15)
    geofence_radius = models.DecimalField(
        max_digits=8,
        decimal_places=2,
        default=Decimal('100.00'),
    )
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'sites_site'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['client'], name='idx_sites_site_client'),
            models.Index(fields=['is_active'], name='idx_sites_site_active'),
            models.Index(fields=['client', 'is_active'], name='idx_sites_site_client_active'),
        ]
        constraints = [
            models.CheckConstraint(
                condition=Q(latitude__gte=Decimal('-90')) & Q(latitude__lte=Decimal('90')),
                name='chk_site_latitude',
            ),
            models.CheckConstraint(
                condition=Q(longitude__gte=Decimal('-180')) & Q(longitude__lte=Decimal('180')),
                name='chk_site_longitude',
            ),
            models.CheckConstraint(
                condition=Q(geofence_radius__gt=Decimal('0')),
                name='chk_site_geofence_radius',
            ),
        ]

    def clean(self):
        errors = {}
        if self.latitude is not None and (self.latitude < Decimal('-90') or self.latitude > Decimal('90')):
            errors['latitude'] = 'Latitude must be between -90 and 90.'
        if self.longitude is not None and (self.longitude < Decimal('-180') or self.longitude > Decimal('180')):
            errors['longitude'] = 'Longitude must be between -180 and 180.'
        if self.geofence_radius is not None and self.geofence_radius <= Decimal('0'):
            errors['geofence_radius'] = 'Geofence radius must be greater than 0.'
        if errors:
            raise ValidationError(errors)

    def __str__(self):
        return f'{self.site_name} ({self.client.company_name})'
