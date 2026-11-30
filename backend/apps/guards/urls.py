from django.urls import include, path
from rest_framework.routers import DefaultRouter

from apps.guards.views import GuardViewSet

app_name = 'guards'

router = DefaultRouter()
router.register(r'', GuardViewSet, basename='guard')

urlpatterns = [
    path('', include(router.urls)),
]
