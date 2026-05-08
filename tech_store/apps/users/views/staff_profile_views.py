from django.db.models import Q
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from apps.users.models import StaffProfile
from apps.users.serializers import StaffProfileManageSerializer
from common.paginators import BasePaginator
from common.perms import IsAdminOrBranchManager


class StaffProfileViewSet(viewsets.ModelViewSet):
    queryset = StaffProfile.objects.filter(active=True).select_related("user", "branch").all()
    serializer_class = StaffProfileManageSerializer
    pagination_class = BasePaginator
    permission_classes = [IsAdminOrBranchManager]

    def get_queryset(self):
        queryset = super().get_queryset()
        user = self.request.user

        branch_id = self.request.query_params.get("branch_id")
        position = self.request.query_params.get("position")
        employment_status = self.request.query_params.get("employment_status")
        keyword = self.request.query_params.get("q")

        if user.role == "branch_manager":
            queryset = queryset.filter(branch=user.branch)

        if branch_id:
            queryset = queryset.filter(branch_id=branch_id)
        if position:
            queryset = queryset.filter(position=position)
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

        return queryset.order_by("-created_at")

    def perform_create(self, serializer):
        if self.request.user.role == "branch_manager":
            serializer.save(branch=self.request.user.branch)
            return
        serializer.save()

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

        return Response({"message": "Staff account deactivated."})

    @action(methods=["post"], detail=True, url_path="activate")
    def activate(self, request, pk=None):
        staff_profile = self.get_object()
        staff_profile.active = True
        if staff_profile.employment_status in {"suspended", "resigned"}:
            staff_profile.employment_status = "working"
            staff_profile.save(update_fields=["active", "employment_status", "updated_at"])
        else:
            staff_profile.save(update_fields=["active", "updated_at"])

        staff_profile.user.is_active = True
        staff_profile.user.save(update_fields=["is_active"])

        return Response({"message": "Staff account activated."})
