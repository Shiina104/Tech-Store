from datetime import timedelta

from django.utils import timezone
from rest_framework import permissions, status, viewsets, generics
from rest_framework.decorators import action
from rest_framework.response import Response

from apps.orders.models import Order, Warranty
from apps.orders.serializers import OrderCreateSerializer, OrderSerializer, WarrantySerializer
from apps.products.models import ProductStock
from common.paginators import BasePaginator
from common.perms import IsSalerOrManager


class OrderViewSet(viewsets.ViewSet, generics.ListAPIView, generics.RetrieveAPIView, generics.CreateAPIView):
    queryset = Order.objects.filter(active=True).select_related("customer", "saler").prefetch_related("order_items").all()
    pagination_class = BasePaginator

    def get_serializer_class(self):
        if self.action == "create":
            return OrderCreateSerializer
        return OrderSerializer

    def get_permissions(self):
        if self.action in ["list", "retrieve", "create"]:
            return [permissions.IsAuthenticated()]
        return [IsSalerOrManager()]

    def get_queryset(self):
        user = self.request.user
        queryset = super().get_queryset()

        if user.role == "customer":
            queryset = queryset.filter(customer=user)
        elif user.role == "saler":
            queryset = queryset.filter(saler=user)
        elif user.role == "branch_manager":
            queryset = queryset.filter(saler__staff_profile__branch=user.branch)

        from_date = self.request.query_params.get("from_date")
        to_date = self.request.query_params.get("to_date")
        payment_status = self.request.query_params.get("payment_status") or self.request.query_params.get("status")

        if from_date:
            queryset = queryset.filter(created_at__date__gte=from_date)
        if to_date:
            queryset = queryset.filter(created_at__date__lte=to_date)
        if payment_status:
            queryset = queryset.filter(payment_status=payment_status)

        return queryset.order_by("-created_at")

    @action(methods=["post"], detail=True, url_path="cancel")
    def cancel_order(self, request, pk):
        order = self.get_object()

        if order.payment_status != "unpaid":
            return Response({"error": "Chỉ có thể hủy đơn hàng chưa thanh toán"}, status=status.HTTP_400_BAD_REQUEST)

        order.payment_status = "cancelled"
        order.save()

        for item in order.order_items.all():
            stock = ProductStock.objects.filter(product=item.product, branch=order.saler.branch).first()
            if stock:
                stock.quantity += item.quantity
                stock.save()

        return Response({"message": "Đã hủy đơn hàng"})

    @action(methods=["post"], detail=True, url_path="confirm-payment")
    def confirm_payment(self, request, pk):
        order = self.get_object()

        if order.payment_status != "unpaid":
            return Response({"error": "Đơn hàng đã được thanh toán hoặc đã hủy"}, status=status.HTTP_400_BAD_REQUEST)

        order.payment_status = "paid"
        order.save()

        for item in order.order_items.all():
            Warranty.objects.create(
                order=order,
                product=item.product,
                end_date=timezone.now() + timedelta(days=item.product.warranty_period * 30),
            )

        return Response({"message": "Xác nhận thanh toán thành công"})

    @action(methods=["get"], detail=False, url_path=r"history/(?P<customer_id>[^/.]+)")
    def customer_history(self, request, customer_id):
        orders = self.get_queryset().filter(customer_id=customer_id)
        page = self.paginate_queryset(orders)
        serializer = self.get_serializer(page, many=True)
        return self.get_paginated_response(serializer.data)


class WarrantyViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Warranty.objects.filter(active=True).select_related("order", "product").all()
    serializer_class = WarrantySerializer
    pagination_class = BasePaginator
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        queryset = super().get_queryset()

        if user.role == "customer":
            queryset = queryset.filter(order__customer=user)
        elif user.role in ["saler", "branch_manager"]:
            queryset = queryset.filter(order__saler__staff_profile__branch=user.branch)

        product_id = self.request.query_params.get("product_id")
        if product_id:
            queryset = queryset.filter(product_id=product_id)

        return queryset.order_by("-created_at")

    @action(methods=["get"], detail=False, url_path=r"check/(?P<product_id>[^/.]+)/(?P<order_id>[^/.]+)")
    def check_warranty(self, request, product_id, order_id):
        try:
            warranty = Warranty.objects.get(product_id=product_id, order_id=order_id, active=True)
            now = timezone.now()
            is_valid = bool(warranty.end_date and warranty.end_date > now)
            return Response(
                {
                    "exists": True,
                    "is_valid": is_valid,
                    "end_date": warranty.end_date,
                    "days_remaining": (warranty.end_date - now).days if is_valid else 0,
                }
            )
        except Warranty.DoesNotExist:
            return Response({"exists": False})
