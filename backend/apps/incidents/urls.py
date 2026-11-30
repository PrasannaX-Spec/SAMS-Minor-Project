from django.urls import include, path
from rest_framework.routers import DefaultRouter

from apps.incidents.views import IncidentViewSet

app_name = 'incidents'

router = DefaultRouter()
router.register(r'', IncidentViewSet, basename='incident')

urlpatterns = [
    path('', include(router.urls)),
]
