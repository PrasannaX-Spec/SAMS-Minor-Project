from django.conf import settings
from django.contrib import admin
from django.urls import include, path
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny

from apps.core.responses import success_response


@api_view(['GET'])
@permission_classes([AllowAny])
def health_check(request):
    """Public health check endpoint for verifying backend availability."""
    return success_response(data={'status': 'ok'}, message='Service is healthy')


urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/v1/health/', health_check, name='health-check'),
    path('api/v1/schema/', SpectacularAPIView.as_view(), name='api-schema'),
    path('api/v1/docs/', SpectacularSwaggerView.as_view(url_name='api-schema'), name='api-docs'),
    path('api/v1/auth/', include('apps.accounts.urls')),
    path('api/v1/clients/', include('apps.clients.urls')),
    path('api/v1/guards/', include('apps.guards.urls')),
    path('api/v1/sites/', include('apps.sites.urls')),
    path('api/v1/schedules/', include('apps.scheduling.urls')),
]

# Include RJ operational module URLs automatically when their urls.py exists.
RJ_URL_ROUTES = [
    ('attendance', 'api/v1/attendance/'),
    ('emergency', 'api/v1/emergency-alerts/'),
    ('incidents', 'api/v1/incidents/'),
    ('requests', 'api/v1/requests/'),
    ('notifications', 'api/v1/notifications/'),
]

for app_name, route_prefix in RJ_URL_ROUTES:
    if (settings.APPS_DIR / app_name / 'urls.py').exists():
        urlpatterns.append(path(route_prefix, include(f'apps.{app_name}.urls')))
