from django.contrib import admin

from apps.requests.models import Request


@admin.register(Request)
class RequestAdmin(admin.ModelAdmin):
    list_display = ('id', 'title', 'guard', 'site', 'status', 'request_timestamp', 'response_timestamp')
    list_filter = ('status', 'request_timestamp')
    search_fields = ('title', 'description', 'guard__full_name', 'site__site_name', 'admin_response')
    readonly_fields = ('request_timestamp', 'created_at', 'updated_at')
