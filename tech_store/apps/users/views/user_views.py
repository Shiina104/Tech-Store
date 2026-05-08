from django.db.models import Q
from rest_framework import permissions, status, viewsets
from rest_framework.decorators import action, api_view, permission_classes
from rest_framework.response import Response
from rest_framework_simplejwt.tokens import RefreshToken

from apps.users.models import Branch, StaffProfile, User
from apps.users.serializers import BranchSerializer, ChangePasswordSerializer, StaffProfileSerializer, UserLoginSerializer, UserRegisterSerializer, UserSerializer
from common.paginators import BasePaginator
from common.perms import IsAdminOrBranchManager


@api_view(["POST"])
@permission_classes([permissions.AllowAny])
def register(request):
    serializer = UserRegisterSerializer(data=request.data)
    if serializer.is_valid():
        user = serializer.save()
        refresh = RefreshToken.for_user(user)
        return Response(
            {
                "user": UserSerializer(user).data,
                "refresh": str(refresh),
                "access": str(refresh.access_token),
            },
            status=status.HTTP_201_CREATED,
        )
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(["POST"])
@permission_classes([permissions.AllowAny])
def login(request):
    serializer = UserLoginSerializer(data=request.data)
    if serializer.is_valid():
        user = serializer.validated_data["user"]
        refresh = RefreshToken.for_user(user)
        return Response(
            {
                "user": UserSerializer(user).data,
                "refresh": str(refresh),
                "access": str(refresh.access_token),
            }
        )
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(["POST"])
@permission_classes([permissions.AllowAny])
def logout(request):
    try:
        refresh_token = request.data["refresh"]
        token = RefreshToken(refresh_token)
        token.blacklist()
        return Response({"message": "Đăng xuất thành công"}, status=status.HTTP_205_RESET_CONTENT)
    except Exception:
        return Response(status=status.HTTP_400_BAD_REQUEST)


@api_view(["POST"])
@permission_classes([permissions.IsAuthenticated])
def change_password(request):
    serializer = ChangePasswordSerializer(data=request.data, context={"request": request})
    serializer.is_valid(raise_exception=True)

    request.user.set_password(serializer.validated_data["new_password"])
    request.user.save(update_fields=["password"])
    return Response({"message": "Password changed successfully."}, status=status.HTTP_200_OK)


class UserViewSet(viewsets.ModelViewSet):
    queryset = User.objects.filter(is_active=True).all()
    serializer_class = UserSerializer
    pagination_class = BasePaginator

    def get_permissions(self):
        if self.action in ["current_user", "update_profile"]:
            return [permissions.IsAuthenticated()]
        if self.action in ["list", "retrieve", "by_branch", "update", "partial_update", "destroy", "create"]:
            return [IsAdminOrBranchManager()]
        return [permissions.IsAuthenticated()]

    def create(self, request, *args, **kwargs):
        return Response(
            {
                "error": "Use /api/auth/register to create customer account or /api/staff-profiles/ to create staff account."
            },
            status=status.HTTP_405_METHOD_NOT_ALLOWED,
        )

    def get_queryset(self):
        queryset = super().get_queryset()
        role = self.request.query_params.get("role")
        branch_id = self.request.query_params.get("branch_id")

        if role:
            queryset = queryset.filter(role=role)
        if branch_id:
            queryset = queryset.filter(staff_profile__branch_id=branch_id)

        return queryset

    @action(methods=["get", "patch"], detail=False, url_path="current")
    def current_user(self, request):
        if request.method == "GET":
            serializer = self.get_serializer(request.user)
            return Response(serializer.data)

        staff_fields = {
            "branch",
            "employee_code",
            "full_name",
            "gender",
            "birthday",
            "address",
            "position",
            "department",
            "branch_joined_date",
            "hire_date",
            "working_methods",
            "employment_status",
            "base_salary",
            "allowance",
            "bonus",
            "work_shift",
            "working_start_time",
            "working_end_time",
        }
        data = request.data.copy()
        staff_data = {k: data.pop(k) for k in list(data.keys()) if k in staff_fields}

        serializer = self.get_serializer(request.user, data=data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()

        if staff_data and request.user.role in {"saler", "receptionist", "technician", "branch_manager", "admin"}:
            staff_profile, _ = StaffProfile.objects.get_or_create(
                user=request.user,
                defaults={"employee_code": staff_data.get("employee_code") or f"EMP{request.user.id:05d}"},
            )
            staff_serializer = StaffProfileSerializer(staff_profile, data=staff_data, partial=True)
            staff_serializer.is_valid(raise_exception=True)
            staff_serializer.save()

        return Response(serializer.data)

    @action(methods=["get"], detail=False, url_path=r"by-branch/(?P<branch_id>[^/.]+)")
    def by_branch(self, request, branch_id):
        users = self.get_queryset().filter(staff_profile__branch_id=branch_id)
        page = self.paginate_queryset(users)
        serializer = self.get_serializer(page, many=True)
        return self.get_paginated_response(serializer.data)


class BranchViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Branch.objects.filter(active=True).all()
    serializer_class = BranchSerializer
    pagination_class = BasePaginator
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        queryset = super().get_queryset()
        kw = self.request.query_params.get("q")
        if kw:
            queryset = queryset.filter(Q(name__icontains=kw) | Q(address__icontains=kw))
        return queryset
