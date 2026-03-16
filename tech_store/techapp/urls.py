from django.urls import path, include
from rest_framework.routers import DefaultRouter
from . import views

router = DefaultRouter()
router.register('users', views.UserViewSet, basename='user')
router.register('branches', views.BranchViewSet, basename='branch')
router.register('categories', views.CategoryViewSet, basename='category')
router.register('products', views.ProductViewSet, basename='product')
router.register('stocks', views.StockViewSet, basename='stock')
router.register('orders', views.OrderViewSet, basename='order')
router.register('warranties', views.WarrantyViewSet, basename='warranty')
router.register('repair-tickets', views.RepairTicketViewSet, basename='repair-ticket')
router.register('work-logs', views.WorkLogViewSet, basename='work-log')
router.register('dashboard', views.DashboardViewSet, basename='dashboard')

urlpatterns = [
    path('', include(router.urls))
]
