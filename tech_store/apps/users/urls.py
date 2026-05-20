from django.urls import include, path
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenRefreshView

from apps.users.views import BranchViewSet, StaffProfileViewSet, UserViewSet, admin_stats, branch_stats, branch_analytics, change_password, login, logout, register, public_branches, contact_branch

router = DefaultRouter()
router.register("users", UserViewSet, basename="user")
router.register("branches", BranchViewSet, basename="branch")
router.register("staff-profiles", StaffProfileViewSet, basename="staff-profile")

urlpatterns = [
    path("auth/register/", register),
    path("auth/login/", login),
    path("auth/logout/", logout),
    path("auth/change-password/", change_password),
    path("auth/token/refresh/", TokenRefreshView.as_view(), name="token_refresh"),
    path("branch-stats/", branch_stats),
    path("branch-analytics/", branch_analytics),
    path("admin-stats/", admin_stats),
    path("branches/public/", public_branches),
    path("contact/", contact_branch),
    path("", include(router.urls)),
]
