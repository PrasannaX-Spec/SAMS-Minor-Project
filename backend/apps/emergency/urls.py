from django.urls import include, path
from rest_framework.routers import DefaultRouter

from apps.emergency.views import EmergencyAlertViewSet

app_name = 'emergency'

router = DefaultRouter()
router.register(r'', EmergencyAlertViewSet, basename='emergency-alert')

urlpatterns = [
    path('', include(router.urls)),
]
