from django.urls import include, path
from rest_framework.routers import DefaultRouter

from apps.scheduling.views import DutyScheduleViewSet

app_name = 'scheduling'

router = DefaultRouter()
router.register(r'', DutyScheduleViewSet, basename='schedule')

urlpatterns = [
    path('', include(router.urls)),
]
