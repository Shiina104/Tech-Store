from django.urls import include, path
from rest_framework.routers import DefaultRouter

from apps.repairs.views import RepairTicketViewSet, WorkLogViewSet

router = DefaultRouter()
router.register("repair-tickets", RepairTicketViewSet, basename="repair-ticket")
router.register("work-logs", WorkLogViewSet, basename="work-log")

urlpatterns = [
    path("", include(router.urls)),
]
