from django.db.models import Q, Sum, F
from django.db.models.functions import TruncMonth
from django.utils import timezone
from rest_framework import permissions, status, viewsets
from rest_framework.decorators import action, api_view, permission_classes
from rest_framework.response import Response
from rest_framework_simplejwt.tokens import RefreshToken

from apps.users.models import Branch, StaffProfile, User
from apps.users.serializers import BranchSerializer, ChangePasswordSerializer, StaffProfileSerializer, UserLoginSerializer, UserRegisterSerializer, UserSerializer
from common.paginators import BasePaginator
from common.perms import IsAdmin, IsAdminOrBranchManager, IsSalerOrReceptionistOrManager


@api_view(["GET"])
@permission_classes([IsAdminOrBranchManager])
def branch_stats(request):
    from apps.repairs.models import RepairTicket
    from apps.products.models import ProductStock

    user = request.user
    branch = user.branch if user.role == "branch_manager" else None

    # Staff
    staff_qs = StaffProfile.objects.filter(active=True)
    if branch:
        staff_qs = staff_qs.filter(branch=branch)
    staff_total = staff_qs.count()
    staff_by_status = {
        s: staff_qs.filter(employment_status=s).count()
        for s in ["working", "resigned", "suspended", "maternity_leave"]
    }

    # Repair tickets
    repair_qs = RepairTicket.objects.filter(active=True)
    if branch:
        repair_qs = repair_qs.filter(branch=branch)
    repair_by_status = {
        s: repair_qs.filter(repair_status=s).count()
        for s in ["reception", "repairing", "completed", "cancelled"]
    }

    # Revenue this month (completed repairs)
    now = timezone.now()
    month_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    revenue = repair_qs.filter(
        repair_status="completed",
        updated_at__gte=month_start,
    ).aggregate(total=Sum("actual_cost"))["total"] or 0

    # Stock
    stock_qs = ProductStock.objects.filter(active=True)
    if branch:
        stock_qs = stock_qs.filter(branch=branch)
    stock_total = stock_qs.count()
    low_stock_count = stock_qs.filter(quantity__lte=5).count()

    return Response({
        "staff_total": staff_total,
        "staff_by_status": staff_by_status,
        "repair_by_status": repair_by_status,
        "revenue_this_month": float(revenue),
        "stock_total_products": stock_total,
        "low_stock_count": low_stock_count,
    })


@api_view(["GET"])
@permission_classes([IsAdminOrBranchManager])
def branch_analytics(request):
    from apps.orders.models import Order, OrderItem
    from apps.repairs.models import RepairTicket

    user = request.user
    branch = user.branch if user.role == "branch_manager" else None

    # Admin can filter by specific branch_id
    if user.role == "admin":
        branch_id_param = request.query_params.get("branch_id")
        if branch_id_param:
            try:
                branch = Branch.objects.get(pk=int(branch_id_param))
            except (Branch.DoesNotExist, ValueError):
                branch = None

    try:
        year = int(request.query_params.get("year", timezone.now().year))
    except (ValueError, TypeError):
        year = timezone.now().year

    month_param = request.query_params.get("month")
    try:
        month = int(month_param) if month_param else None
    except (ValueError, TypeError):
        month = None

    # ── Revenue by month ──────────────────────────────────────────────────────
    order_qs = Order.objects.filter(active=True, payment_status="paid", created_at__year=year)
    repair_qs = RepairTicket.objects.filter(active=True, repair_status="completed", updated_at__year=year)

    if branch:
        order_qs = order_qs.filter(saler__staff_profile__branch=branch)
        repair_qs = repair_qs.filter(branch=branch)

    order_by_month = (
        order_qs.annotate(m=TruncMonth("created_at"))
        .values("m")
        .annotate(total=Sum("total_amount"))
        .order_by("m")
    )
    repair_by_month = (
        repair_qs.annotate(m=TruncMonth("updated_at"))
        .values("m")
        .annotate(total=Sum("actual_cost"))
        .order_by("m")
    )

    sales_map = {row["m"].month: float(row["total"] or 0) for row in order_by_month}
    repair_map = {row["m"].month: float(row["total"] or 0) for row in repair_by_month}

    revenue_by_month = [
        {"month": m, "sales_revenue": sales_map.get(m, 0), "repair_revenue": repair_map.get(m, 0)}
        for m in range(1, 13)
    ]

    # ── Revenue by week (when month is specified) ─────────────────────────────
    revenue_by_week = None
    if month:
        import calendar
        import math
        from django.db.models.functions import TruncDay

        month_order_qs = order_qs.filter(created_at__month=month)
        month_repair_qs = repair_qs.filter(updated_at__month=month)

        order_daily = (
            month_order_qs
            .annotate(day=TruncDay("created_at"))
            .values("day")
            .annotate(total=Sum("total_amount"))
        )
        repair_daily = (
            month_repair_qs
            .annotate(day=TruncDay("updated_at"))
            .values("day")
            .annotate(total=Sum("actual_cost"))
        )

        def week_of_month(day_num):
            return (day_num - 1) // 7 + 1

        sales_week_map: dict = {}
        for row in order_daily:
            w = week_of_month(row["day"].day)
            sales_week_map[w] = sales_week_map.get(w, 0) + float(row["total"] or 0)

        repair_week_map: dict = {}
        for row in repair_daily:
            w = week_of_month(row["day"].day)
            repair_week_map[w] = repair_week_map.get(w, 0) + float(row["total"] or 0)

        _, days_in_month = calendar.monthrange(year, month)
        num_weeks = math.ceil(days_in_month / 7)
        revenue_by_week = [
            {"week": w, "sales_revenue": sales_week_map.get(w, 0), "repair_revenue": repair_week_map.get(w, 0)}
            for w in range(1, num_weeks + 1)
        ]

    # ── Top products ──────────────────────────────────────────────────────────
    item_qs = OrderItem.objects.filter(order__active=True, order__payment_status="paid", order__created_at__year=year)
    if month:
        item_qs = item_qs.filter(order__created_at__month=month)
    if branch:
        item_qs = item_qs.filter(order__saler__staff_profile__branch=branch)

    top_products = (
        item_qs
        .values("product_id", "product__name")
        .annotate(quantity_sold=Sum("quantity"), revenue=Sum(F("quantity") * F("price")))
        .order_by("-quantity_sold")[:10]
    )

    return Response({
        "year": year,
        "month": month,
        "revenue_by_month": revenue_by_month,
        "revenue_by_week": revenue_by_week,
        "top_products": [
            {
                "product_id": p["product_id"],
                "product_name": p["product__name"],
                "quantity_sold": p["quantity_sold"],
                "revenue": float(p["revenue"] or 0),
            }
            for p in top_products
        ],
    })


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
    queryset = User.objects.all()
    serializer_class = UserSerializer
    pagination_class = BasePaginator

    def get_permissions(self):
        if self.action in ["current_user", "update_profile"]:
            return [permissions.IsAuthenticated()]
        if self.action in ["customers"]:
            return [IsSalerOrReceptionistOrManager()]
        if self.action in ["deactivate", "activate"]:
            return [IsAdmin()]
        if self.action in ["list", "retrieve", "by_branch", "update", "partial_update", "destroy", "create"]:
            return [IsAdminOrBranchManager()]
        return [permissions.IsAuthenticated()]

    def get_queryset(self):
        queryset = super().get_queryset()
        # Non-admin sees only active users
        user = self.request.user
        if not (user.is_authenticated and user.role == "admin"):
            queryset = queryset.filter(is_active=True)
        role = self.request.query_params.get("role")
        branch_id = self.request.query_params.get("branch_id")
        if role:
            queryset = queryset.filter(role=role)
        if branch_id:
            queryset = queryset.filter(staff_profile__branch_id=branch_id)
        return queryset

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        instance.is_active = False
        instance.save(update_fields=["is_active"])
        return Response(status=status.HTTP_204_NO_CONTENT)

    @action(methods=["post"], detail=True, url_path="deactivate")
    def deactivate(self, request, pk=None):
        instance = self.get_object()
        instance.is_active = False
        instance.save(update_fields=["is_active"])
        return Response({"message": "\u0110\u00e3 v\u00f4 hi\u1ec7u ho\u00e1 t\u00e0i kho\u1ea3n."})

    @action(methods=["post"], detail=True, url_path="activate")
    def activate(self, request, pk=None):
        instance = User.objects.filter(pk=pk).first()
        if not instance:
            return Response({"error": "Kh\u00f4ng t\u00ecm th\u1ea5y ng\u01b0\u1eddi d\u00f9ng."}, status=status.HTTP_404_NOT_FOUND)
        instance.is_active = True
        instance.save(update_fields=["is_active"])
        return Response({"message": "\u0110\u00e3 k\u00edch ho\u1ea1t t\u00e0i kho\u1ea3n."})

    def create(self, request, *args, **kwargs):
        # Allow admin to create customers directly
        if request.user.role == "admin":
            data = request.data.copy()
            if not data.get("role"):
                data["role"] = "customer"
            serializer = UserRegisterSerializer(data=data)
            serializer.is_valid(raise_exception=True)
            user = serializer.save()
            return Response(UserSerializer(user).data, status=status.HTTP_201_CREATED)
        return Response(
            {
                "error": "Use /api/auth/register to create customer account or /api/staff-profiles/ to create staff account."
            },
            status=status.HTTP_405_METHOD_NOT_ALLOWED,
        )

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
                defaults={},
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

    @action(methods=["get"], detail=False, url_path="customers")
    def customers(self, request):
        queryset = User.objects.filter(is_active=True, role="customer")

        keyword = request.query_params.get("q")
        if keyword:
            queryset = queryset.filter(
                Q(username__icontains=keyword)
                | Q(first_name__icontains=keyword)
                | Q(last_name__icontains=keyword)
                | Q(email__icontains=keyword)
                | Q(phone__icontains=keyword)
            )

        queryset = queryset.order_by("username")
        page = self.paginate_queryset(queryset)
        serializer = self.get_serializer(page, many=True)
        return self.get_paginated_response(serializer.data)


class BranchViewSet(viewsets.ModelViewSet):
    queryset = Branch.objects.all()
    serializer_class = BranchSerializer
    pagination_class = BasePaginator

    def get_permissions(self):
        if self.action in ["list", "retrieve"]:
            return [permissions.IsAuthenticated()]
        return [IsAdmin()]

    def get_queryset(self):
        queryset = super().get_queryset()
        # Non-admin sees only active branches
        user = self.request.user
        if not (user.is_authenticated and user.role == "admin"):
            queryset = queryset.filter(active=True)
        kw = self.request.query_params.get("q")
        if kw:
            queryset = queryset.filter(Q(name__icontains=kw) | Q(address__icontains=kw))
        return queryset

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        instance.active = False
        instance.save(update_fields=["active"])
        return Response(status=status.HTTP_204_NO_CONTENT)

    @action(methods=["post"], detail=True, url_path="activate")
    def activate(self, request, pk=None):
        instance = Branch.objects.filter(pk=pk).first()
        if not instance:
            return Response({"error": "Kh\u00f4ng t\u00ecm th\u1ea5y chi nh\u00e1nh."}, status=status.HTTP_404_NOT_FOUND)
        instance.active = True
        instance.save(update_fields=["active"])
        return Response({"message": "\u0110\u00e3 k\u00edch ho\u1ea1t chi nh\u00e1nh."})


@api_view(["GET"])
@permission_classes([permissions.AllowAny])
def public_branches(request):
    """Public endpoint — returns basic branch info for the contact page."""
    branches = Branch.objects.filter(active=True).values(
        "id", "name", "address", "phone", "email", "opening_hours"
    )
    return Response(list(branches))


@api_view(["POST"])
@permission_classes([permissions.AllowAny])
def contact_branch(request):
    """Send a contact email to a branch. No authentication required."""
    from django.core.mail import EmailMessage
    from django.core.validators import validate_email
    from django.core.exceptions import ValidationError

    data = request.data
    branch_id = data.get("branch_id")
    first_name = str(data.get("first_name", "")).strip()
    last_name = str(data.get("last_name", "")).strip()
    sender_email = str(data.get("email", "")).strip()
    phone = str(data.get("phone", "")).strip()
    subject = str(data.get("subject", "")).strip() or "Li\u00ean h\u1ec7 kh\u00e1ch h\u00e0ng"
    message = str(data.get("message", "")).strip()

    # Validation
    errors = {}
    if not first_name:
        errors["first_name"] = "Vui l\u00f2ng nh\u1eadp h\u1ecd."
    if not last_name:
        errors["last_name"] = "Vui l\u00f2ng nh\u1eadp t\u00ean."
    if not sender_email:
        errors["email"] = "Vui l\u00f2ng nh\u1eadp email."
    else:
        try:
            validate_email(sender_email)
        except ValidationError:
            errors["email"] = "Email kh\u00f4ng h\u1ee3p l\u1ec7."
    if not message:
        errors["message"] = "Vui l\u00f2ng nh\u1eadp n\u1ed9i dung."
    if not branch_id:
        errors["branch_id"] = "Vui l\u00f2ng ch\u1ecdn chi nh\u00e1nh."

    if errors:
        return Response({"errors": errors}, status=status.HTTP_400_BAD_REQUEST)

    try:
        branch = Branch.objects.get(pk=branch_id, active=True)
    except Branch.DoesNotExist:
        return Response({"error": "Chi nh\u00e1nh kh\u00f4ng t\u1ed3n t\u1ea1i."}, status=status.HTTP_404_NOT_FOUND)

    recipient = branch.email
    if not recipient:
        return Response({"error": "Chi nh\u00e1nh n\u00e0y ch\u01b0a c\u00f3 email li\u00ean h\u1ec7."}, status=status.HTTP_400_BAD_REQUEST)

    full_name = f"{first_name} {last_name}"
    body = (
        f"H\u1ecd t\u00ean: {full_name}\n"
        f"Email: {sender_email}\n"
        f"S\u1ed1 \u0111i\u1ec7n tho\u1ea1i: {phone or 'Kh\u00f4ng c\u00f3'}\n\n"
        f"N\u1ed9i dung:\n{message}"
    )

    try:
        email = EmailMessage(
            subject=f"[TechStore] {subject}",
            body=body,
            to=[recipient],
            reply_to=[sender_email],
        )
        email.send(fail_silently=False)
    except Exception as exc:
        return Response({"error": f"Kh\u00f4ng g\u1eedi \u0111\u01b0\u1ee3c email: {exc}"}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    return Response({"message": "G\u1eedi th\u00e0nh c\u00f4ng!"})


@api_view(["GET"])
@permission_classes([IsAdmin])
def admin_stats(request):
    from apps.repairs.models import RepairTicket
    from apps.orders.models import Order
    from apps.products.models import ProductStock

    now = timezone.now()
    month_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)

    total_users = User.objects.filter(is_active=True).count()
    total_customers = User.objects.filter(is_active=True, role="customer").count()
    total_staff = StaffProfile.objects.filter(active=True).count()
    total_branches = Branch.objects.filter(active=True).count()

    orders_this_month = Order.objects.filter(active=True, created_at__gte=month_start).count()
    revenue_this_month = Order.objects.filter(
        active=True, payment_status="paid", created_at__gte=month_start
    ).aggregate(total=Sum("total_amount"))["total"] or 0

    repair_revenue_this_month = RepairTicket.objects.filter(
        active=True, repair_status="completed", payment_status="paid", updated_at__gte=month_start
    ).aggregate(total=Sum("actual_cost"))["total"] or 0

    pending_orders = Order.objects.filter(active=True, status="pending").count()
    active_repairs = RepairTicket.objects.filter(active=True, repair_status__in=["reception", "repairing"]).count()
    low_stock = ProductStock.objects.filter(active=True, quantity__lte=5).count()

    # Per-branch revenue this month
    branch_revenue = (
        Order.objects.filter(active=True, payment_status="paid", created_at__gte=month_start)
        .values("saler__staff_profile__branch__name")
        .annotate(revenue=Sum("total_amount"))
        .order_by("-revenue")
    )
    branches_data = [
        {"branch": r["saler__staff_profile__branch__name"] or "Khác", "revenue": float(r["revenue"] or 0)}
        for r in branch_revenue
    ]

    return Response({
        "total_users": total_users,
        "total_customers": total_customers,
        "total_staff": total_staff,
        "total_branches": total_branches,
        "orders_this_month": orders_this_month,
        "revenue_this_month": float(revenue_this_month),
        "repair_revenue_this_month": float(repair_revenue_this_month),
        "pending_orders": pending_orders,
        "active_repairs": active_repairs,
        "low_stock": low_stock,
        "branch_revenue": branches_data,
    })
