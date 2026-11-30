from django.contrib import admin

from apps.attendance.models import Attendance


@admin.register(Attendance)
class AttendanceAdmin(admin.ModelAdmin):
    list_display = (
        'id',
        'guard',
        'schedule',
        'status',
        'check_in_time',
        'check_out_time',
        'working_duration',
    )
    list_filter = ('status', 'created_at')
    search_fields = ('guard__full_name', 'schedule__site__site_name')
    readonly_fields = [field.name for field in Attendance._meta.fields]

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False

    def has_delete_permission(self, request, obj=None):
        return False
