from django.contrib import admin

from apps.guards.models import Guard


@admin.register(Guard)
class GuardAdmin(admin.ModelAdmin):
    list_display = ('id', 'full_name', 'phone_number', 'user', 'is_active', 'created_at')
    list_filter = ('is_active',)
    search_fields = ('full_name', 'phone_number', 'user__username', 'user__email')
