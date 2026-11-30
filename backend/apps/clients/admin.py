from django.contrib import admin

from apps.clients.models import Client


@admin.register(Client)
class ClientAdmin(admin.ModelAdmin):
    list_display = ('id', 'company_name', 'user', 'contact_person', 'is_active', 'created_at')
    list_filter = ('is_active',)
    search_fields = ('company_name', 'contact_person', 'user__username', 'user__email')
