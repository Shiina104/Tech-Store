from django.db.models import Q
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from apps.notifications.services import send_notification
from apps.users.models import StaffProfile
from apps.users.serializers import StaffProfileManageSerializer
from common.paginators import BasePaginator
from common.perms import IsAdminOrBranchManager


class StaffProfileViewSet(viewsets.ModelViewSet):
    queryset = StaffProfile.objects.select_related("user", "branch").all()
    serializer_class = StaffProfileManageSerializer
    pagination_class = BasePaginator
    permission_classes = [IsAdminOrBranchManager]

    def get_queryset(self):
        queryset = super().get_queryset()
        user = self.request.user

        branch_id = self.request.query_params.get("branch_id")
        employment_status = self.request.query_params.get("employment_status")
        keyword = self.request.query_params.get("q")

        if user.role == "branch_manager":
            queryset = queryset.filter(branch=user.branch)

        if branch_id:
            queryset = queryset.filter(branch_id=branch_id)
        if employment_status:
            queryset = queryset.filter(employment_status=employment_status)
        if keyword:
            queryset = queryset.filter(
                Q(employee_code__icontains=keyword)
                | Q(full_name__icontains=keyword)
                | Q(user__username__icontains=keyword)
                | Q(user__first_name__icontains=keyword)
                | Q(user__last_name__icontains=keyword)
            )

        active_param = self.request.query_params.get("active", "true")
        if active_param == "true":
            queryset = queryset.filter(active=True)
        elif active_param == "false":
            queryset = queryset.filter(active=False)
        # active=all → no filter

        return queryset.order_by("-created_at")

    def perform_create(self, serializer):
        if self.request.user.role == "branch_manager":
            serializer.save(branch=self.request.user.branch)
            return
        serializer.save()

    def perform_update(self, serializer):
        staff_profile = serializer.save()
        try:
            send_notification(
                user=staff_profile.user,
                title="Th\u00f4ng tin t\u00e0i kho\u1ea3n \u0111\u01b0\u1ee3c c\u1eadp nh\u1eadt",
                message=f"Qu\u1ea3n l\u00fd \u0111\u00e3 c\u1eadp nh\u1eadt th\u00f4ng tin ho\u1eb7c tr\u1ea1ng th\u00e1i c\u1ee7a t\u00e0i kho\u1ea3n b\u1ea1n. Vui l\u00f2ng ki\u1ec3m tra l\u1ea1i.",
                notification_type="system",
                metadata={"staff_profile_id": staff_profile.id},
            )
        except Exception:
            pass

    @action(methods=["post"], detail=True, url_path="reset-password")
    def reset_password(self, request, pk=None):
        staff_profile = self.get_object()
        new_password = request.data.get("new_password")

        if not new_password:
            return Response({"error": "new_password is required."}, status=status.HTTP_400_BAD_REQUEST)

        if len(new_password) < 6:
            return Response({"error": "new_password must be at least 6 characters."}, status=status.HTTP_400_BAD_REQUEST)

        staff_profile.user.set_password(new_password)
        staff_profile.user.save(update_fields=["password"])
        return Response({"message": "Staff password reset successfully."})

    @action(methods=["post"], detail=True, url_path="deactivate")
    def deactivate(self, request, pk=None):
        staff_profile = self.get_object()
        staff_profile.active = False
        staff_profile.employment_status = "suspended"
        staff_profile.save(update_fields=["active", "employment_status", "updated_at"])

        staff_profile.user.is_active = False
        staff_profile.user.save(update_fields=["is_active"])

        try:
            send_notification(
                user=staff_profile.user,
                title="T\u00e0i kho\u1ea3n b\u1ecb v\u00f4 hi\u1ec7u h\u00f3a",
                message="T\u00e0i kho\u1ea3n nh\u00e2n vi\u00ean c\u1ee7a b\u1ea1n \u0111\u00e3 b\u1ecb t\u1ea1m kh\u00f3a. Li\u00ean h\u1ec7 qu\u1ea3n l\u00fd \u0111\u1ec3 bi\u1ebft th\u00eam chi ti\u1ebft.",
                notification_type="system",
                metadata={"staff_profile_id": staff_profile.id},
            )
        except Exception:
            pass

        return Response({"message": "Staff account deactivated."})

    @action(methods=["post"], detail=True, url_path="activate")
    def activate(self, request, pk=None):
        # Bypass the active filter so we can fetch deactivated staff
        try:
            staff_profile = StaffProfile.objects.select_related("user").get(pk=pk)
        except StaffProfile.DoesNotExist:
            return Response({"error": "Nhân viên không tồn tại."}, status=status.HTTP_404_NOT_FOUND)

        if request.user.role == "branch_manager" and staff_profile.branch != request.user.branch:
            return Response({"error": "Bạn không có quyền thực hiện thao tác này."}, status=status.HTTP_403_FORBIDDEN)

        staff_profile.active = True
        if staff_profile.employment_status in {"suspended", "resigned"}:
            staff_profile.employment_status = "working"
            staff_profile.save(update_fields=["active", "employment_status", "updated_at"])
        else:
            staff_profile.save(update_fields=["active", "updated_at"])

        staff_profile.user.is_active = True
        staff_profile.user.save(update_fields=["is_active"])

        try:
            send_notification(
                user=staff_profile.user,
                title="T\u00e0i kho\u1ea3n \u0111\u01b0\u1ee3c k\u00edch ho\u1ea1t tr\u1edf l\u1ea1i",
                message="T\u00e0i kho\u1ea3n nh\u00e2n vi\u00ean c\u1ee7a b\u1ea1n \u0111\u00e3 \u0111\u01b0\u1ee3c k\u00edch ho\u1ea1t tr\u1edf l\u1ea1i. B\u1ea1n c\u00f3 th\u1ec3 \u0111\u0103ng nh\u1eadp b\u00ecnh th\u01b0\u1eddng.",
                notification_type="system",
                metadata={"staff_profile_id": staff_profile.id},
            )
        except Exception:
            pass

        return Response({"message": "Staff account activated."})
