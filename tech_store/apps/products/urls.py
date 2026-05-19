from django.urls import include, path
from rest_framework.routers import DefaultRouter

from apps.products.views import CategoryViewSet, ProductViewSet, StockLogViewSet, StockViewSet

router = DefaultRouter()
router.register("categories", CategoryViewSet, basename="category")
router.register("products", ProductViewSet, basename="product")
router.register("stocks", StockViewSet, basename="stock")
router.register("stock-logs", StockLogViewSet, basename="stock-log")

urlpatterns = [
    path("", include(router.urls)),
]
