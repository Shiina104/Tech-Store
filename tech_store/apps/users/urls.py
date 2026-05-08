from django.urls import include, path
from rest_framework.routers import DefaultRouter

from apps.users.views import BranchViewSet, StaffProfileViewSet, UserViewSet, change_password, login, logout, register

router = DefaultRouter()
router.register("users", UserViewSet, basename="user")
router.register("branches", BranchViewSet, basename="branch")
router.register("staff-profiles", StaffProfileViewSet, basename="staff-profile")

urlpatterns = [
    path("auth/register", register),
    path("auth/login", login),
    path("auth/logout", logout),
    path("auth/change-password", change_password),
    path("", include(router.urls)),
]
