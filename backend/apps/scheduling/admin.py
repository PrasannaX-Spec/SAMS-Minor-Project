from django.contrib import admin

from apps.scheduling.models import DutySchedule


@admin.register(DutySchedule)
class DutyScheduleAdmin(admin.ModelAdmin):
    list_display = ('id', 'guard', 'client', 'site', 'duty_date', 'start_time', 'end_time', 'status')
    list_filter = ('status', 'duty_date', 'client', 'site')
    search_fields = ('guard__full_name', 'client__company_name', 'site__site_name')
