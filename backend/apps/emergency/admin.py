from django.contrib import admin

from apps.emergency.models import EmergencyAlert


@admin.register(EmergencyAlert)
class EmergencyAlertAdmin(admin.ModelAdmin):
    list_display = ('id', 'guard', 'site', 'status', 'alert_timestamp', 'response_timestamp')
    list_filter = ('status', 'alert_timestamp')
    search_fields = ('guard__full_name', 'site__site_name', 'description', 'admin_response')
    readonly_fields = ('alert_timestamp', 'created_at', 'updated_at')
