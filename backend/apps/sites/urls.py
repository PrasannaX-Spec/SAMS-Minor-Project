from django.urls import include, path
from rest_framework.routers import DefaultRouter

from apps.sites.views import SiteViewSet

app_name = 'sites'

router = DefaultRouter()
router.register(r'', SiteViewSet, basename='site')

urlpatterns = [
    path('', include(router.urls)),
]
