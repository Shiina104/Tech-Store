from django.urls import include, path
from rest_framework.routers import DefaultRouter

from apps.repairs.views import RepairTicketViewSet, RepairLogViewSet, WorkLogViewSet

router = DefaultRouter()
router.register("repair-tickets", RepairTicketViewSet, basename="repair-ticket")
router.register("repair-logs", RepairLogViewSet, basename="repair-log")
router.register("work-logs", WorkLogViewSet, basename="work-log")

urlpatterns = [
    path("", include(router.urls)),
]
