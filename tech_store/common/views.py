from datetime import timedelta

from django.db.models import Q, Sum
from django.utils import timezone
from rest_framework import permissions, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from apps.orders.models import Order, Warranty
from apps.products.models import ProductStock
from apps.repairs.models import RepairTicket, WorkLog
from apps.users.models import Branch
from apps.orders.views import OrderViewSet, WarrantyViewSet
from apps.products.views import CategoryViewSet, ProductViewSet, StockViewSet
from apps.repairs.views import RepairTicketViewSet, WorkLogViewSet
from apps.users.views import BranchViewSet, UserViewSet, login, logout, register


class DashboardViewSet(viewsets.ViewSet):
    permission_classes = [permissions.IsAuthenticated]

    @action(methods=["get"], detail=False, url_path="overview")
    def overview(self, request):
        user = request.user
        today = timezone.now().date()

        if user.role == "admin":
            data = {
                "total_revenue_today": Order.objects.filter(
                    created_at__date=today,
                    payment_status="paid",
                ).aggregate(Sum("total_amount"))["total_amount__sum"] or 0,
                "total_orders_today": Order.objects.filter(created_at__date=today).count(),
                "total_repair_tickets_today": RepairTicket.objects.filter(created_at__date=today).count(),
                "low_stock_count": ProductStock.objects.filter(quantity__lte=10).count(),
                "revenue_by_branch": Branch.objects.annotate(
                    revenue=Sum(
                        "saler_orders__total_amount",
                        filter=Q(saler_orders__created_at__date=today, saler_orders__payment_status="paid"),
                    )
                ).values("name", "revenue"),
            }
        elif user.role == "branch_manager":
            data = {
                "total_revenue_today": Order.objects.filter(
                    saler__staff_profile__branch=user.branch,
                    created_at__date=today,
                    payment_status="paid",
                ).aggregate(Sum("total_amount"))["total_amount__sum"] or 0,
                "total_orders_today": Order.objects.filter(saler__staff_profile__branch=user.branch, created_at__date=today).count(),
                "total_repair_tickets_today": RepairTicket.objects.filter(
                    receptionist__staff_profile__branch=user.branch,
                    created_at__date=today,
                ).count(),
                "low_stock_count": ProductStock.objects.filter(branch=user.branch, quantity__lte=10).count(),
            }
        elif user.role == "saler":
            data = {
                "total_sales_today": Order.objects.filter(
                    saler=user,
                    created_at__date=today,
                    payment_status="paid",
                ).aggregate(Sum("total_amount"))["total_amount__sum"] or 0,
                "total_orders_today": Order.objects.filter(saler=user, created_at__date=today).count(),
            }
        elif user.role == "receptionist":
            data = {
                "total_tickets_today": RepairTicket.objects.filter(receptionist=user, created_at__date=today).count(),
                "pending_tickets": RepairTicket.objects.filter(receptionist=user, repair_status="reception").count(),
            }
        elif user.role == "technician":
            data = {
                "assigned_tickets": RepairTicket.objects.filter(
                    repair_ticket_work_logs__technician=user,
                    repair_ticket_work_logs__end_date__isnull=True,
                ).distinct().count(),
                "completed_today": WorkLog.objects.filter(technician=user, end_date__date=today).count(),
            }
        else:
            data = {
                "total_orders": Order.objects.filter(customer=user).count(),
                "total_repairs": RepairTicket.objects.filter(customer=user).count(),
                "active_warranties": Warranty.objects.filter(order__customer=user, end_date__gte=timezone.now()).count(),
            }

        return Response(data)

    @action(methods=["get"], detail=False, url_path="recent-activities")
    def recent_activities(self, request):
        user = request.user
        limit = int(request.query_params.get("limit", 10))

        if user.role != "customer":
            return Response([])

        orders = Order.objects.filter(customer=user).order_by("-created_at")[:limit]
        repairs = RepairTicket.objects.filter(customer=user).order_by("-created_at")[:limit]

        activities = []
        for order in orders:
            activities.append(
                {
                    "type": "order",
                    "id": order.id,
                    "description": f"Order #{order.id} - {order.total_amount}",
                    "status": order.payment_status,
                    "created_at": order.created_at,
                }
            )

        for repair in repairs:
            activities.append(
                {
                    "type": "repair",
                    "id": repair.id,
                    "description": f"Repair ticket #{repair.id}",
                    "status": repair.repair_status,
                    "created_at": repair.created_at,
                }
            )

        activities.sort(key=lambda x: x["created_at"], reverse=True)
        return Response(activities[:limit])