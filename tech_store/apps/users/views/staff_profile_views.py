from django.db.models import Q
from rest_framework import permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from apps.notifications.services import send_notification
from apps.users.models import StaffProfile
from apps.users.serializers import StaffProfileManageSerializer
from common.paginators import BasePaginator
from common.perms import IsAdminOrBranchManager

STAFF_ROLES = {"saler", "receptionist", "technician", "branch_manager"}

SELF_EDITABLE_FIELDS = {"full_name", "gender", "birthday", "address"}


class StaffProfileViewSet(viewsets.ModelViewSet):
    queryset = StaffProfile.objects.select_related("user", "branch").all()
    serializer_class = StaffProfileManageSerializer
    pagination_class = BasePaginator
    permission_classes = [IsAdminOrBranchManager]

    def get_permissions(self):
        if self.action in ("me", "update_me"):
            return [permissions.IsAuthenticated()]
        return super().get_permissions()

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
                title="Thông tin tài khoản được cập nhật",
                message=f"Quản lý đã cập nhật thông tin hoặc trạng thái của tài khoản bạn. Vui lòng kiểm tra lại.",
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
                title="Tài khoản bị vô hiệu hóa",
                message="Tài khoản nhân viên của bạn đã bị tạm khóa. Liên hệ quản lý để biết thêm chi tiết.",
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
                title="Tài khoản được kích hoạt trở lại",
                message="Tài khoản nhân viên của bạn đã được kích hoạt trở lại. Bạn có thể đăng nhập bình thường.",
                notification_type="system",
                metadata={"staff_profile_id": staff_profile.id},
            )
        except Exception:
            pass

        return Response({"message": "Staff account activated."})

    @action(methods=["get"], detail=False, url_path="me")
    def me(self, request):
        """Return the logged-in staff user's own profile."""
        if request.user.role not in STAFF_ROLES:
            return Response({"error": "Chỉ dành cho nhân viên."}, status=status.HTTP_403_FORBIDDEN)
        try:
            profile = StaffProfile.objects.select_related("user", "branch").get(user=request.user)
        except StaffProfile.DoesNotExist:
            return Response({"error": "Hồ sơ nhân viên không tồn tại."}, status=status.HTTP_404_NOT_FOUND)
        serializer = self.get_serializer(profile)
        return Response(serializer.data)

    @action(methods=["patch"], detail=False, url_path="update-me")
    def update_me(self, request):
        """Allow staff to update only their own editable fields."""
        if request.user.role not in STAFF_ROLES:
            return Response({"error": "Chỉ dành cho nhân viên."}, status=status.HTTP_403_FORBIDDEN)
        try:
            profile = StaffProfile.objects.select_related("user", "branch").get(user=request.user)
        except StaffProfile.DoesNotExist:
            return Response({"error": "Hồ sơ nhân viên không tồn tại."}, status=status.HTTP_404_NOT_FOUND)

        data = {k: v for k, v in request.data.items() if k in SELF_EDITABLE_FIELDS}
        serializer = self.get_serializer(profile, data=data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)
