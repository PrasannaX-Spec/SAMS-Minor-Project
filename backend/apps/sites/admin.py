from django.contrib import admin

from apps.sites.models import Site


@admin.register(Site)
class SiteAdmin(admin.ModelAdmin):
    list_display = ('id', 'site_name', 'client', 'geofence_radius', 'is_active', 'created_at')
    list_filter = ('is_active', 'client')
    search_fields = ('site_name', 'address', 'client__company_name')
