from django.urls import include, path
from rest_framework.routers import DefaultRouter

from apps.queues.views import QueueLogViewSet, QueueTicketViewSet

router = DefaultRouter()
router.register("queue-tickets", QueueTicketViewSet, basename="queue-ticket")
router.register("queue-logs", QueueLogViewSet, basename="queue-log")

urlpatterns = [
    path("", include(router.urls)),
]