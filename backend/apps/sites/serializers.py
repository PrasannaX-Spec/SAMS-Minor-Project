from decimal import Decimal

from rest_framework import serializers

from apps.sites.models import Site


class SiteReadSerializer(serializers.ModelSerializer):
    """Read serializer for Site records."""

    client_name = serializers.CharField(source='client.company_name', read_only=True)

    class Meta:
        model = Site
        fields = [
            'id',
            'client',
            'client_name',
            'site_name',
            'address',
            'latitude',
            'longitude',
            'geofence_radius',
            'is_active',
            'created_at',
            'updated_at',
        ]
        read_only_fields = fields


class SiteWriteSerializer(serializers.ModelSerializer):
    """Admin serializer to create or update Site records with coordinate/geofence validation."""

    class Meta:
        model = Site
        fields = [
            'client',
            'site_name',
            'address',
            'latitude',
            'longitude',
            'geofence_radius',
            'is_active',
        ]

    def validate_latitude(self, value):
        if value < Decimal('-90') or value > Decimal('90'):
            raise serializers.ValidationError('Latitude must be between -90 and 90.')
        return value

    def validate_longitude(self, value):
        if value < Decimal('-180') or value > Decimal('180'):
            raise serializers.ValidationError('Longitude must be between -180 and 180.')
        return value

    def validate_geofence_radius(self, value):
        if value <= Decimal('0'):
            raise serializers.ValidationError('Geofence radius must be greater than 0 meters.')
        return value

    def validate_client(self, client):
        if not client.is_active or not client.user.is_active:
            raise serializers.ValidationError('Cannot associate a site with an inactive client.')
        return client
