from django.urls import include, path
from rest_framework.routers import DefaultRouter

from apps.orders.views import OrderViewSet, WarrantyViewSet

router = DefaultRouter()
router.register("orders", OrderViewSet, basename="order")
router.register("warranties", WarrantyViewSet, basename="warranty")

urlpatterns = [
    path("", include(router.urls)),
]
