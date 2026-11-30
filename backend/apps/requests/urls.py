from django.urls import include, path
from rest_framework.routers import DefaultRouter

from apps.requests.views import RequestViewSet

app_name = 'requests'

router = DefaultRouter()
router.register(r'', RequestViewSet, basename='request')

urlpatterns = [
    path('', include(router.urls)),
]
