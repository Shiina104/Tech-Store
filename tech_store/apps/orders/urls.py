from django.urls import include, path
from rest_framework.routers import DefaultRouter

from apps.orders.views import CartViewSet, OrderViewSet, WarrantyViewSet, WishlistViewSet

router = DefaultRouter()
router.register("orders", OrderViewSet, basename="order")
router.register("warranties", WarrantyViewSet, basename="warranty")
router.register("cart", CartViewSet, basename="cart")
router.register("wishlist", WishlistViewSet, basename="wishlist")

urlpatterns = [
    path("", include(router.urls)),
]
