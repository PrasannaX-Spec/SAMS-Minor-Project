from django.contrib import admin

from apps.incidents.models import Incident


@admin.register(Incident)
class IncidentAdmin(admin.ModelAdmin):
    list_display = ('id', 'title', 'guard', 'site', 'status', 'incident_timestamp', 'response_timestamp')
    list_filter = ('status', 'incident_timestamp')
    search_fields = ('title', 'description', 'guard__full_name', 'site__site_name', 'admin_response')
    readonly_fields = ('incident_timestamp', 'created_at', 'updated_at')
