from django.shortcuts import get_object_or_404
from datetime import timedelta

from django.utils import timezone
from django.db.models import Q
from rest_framework import permissions, status, viewsets, generics
from rest_framework.decorators import action
from rest_framework.response import Response

from apps.notifications.services import send_notification
from apps.invoices.services import create_order_invoice
from apps.orders.models import Order, OrderLog, Warranty
from apps.orders.serializers import OrderCreateSerializer, OrderLogSerializer, OrderSerializer, OrderUpdateSerializer, WarrantySerializer
from apps.products.models import ProductStock
from common.paginators import BasePaginator
from common.perms import IsAdminOrBranchManager, IsSalerOrManager


class OrderViewSet(viewsets.ModelViewSet):
    queryset = Order.objects.filter(active=True).select_related("customer", "saler", "pickup_branch").prefetch_related("order_items").all()
    pagination_class = BasePaginator

    def get_serializer_class(self):
        if self.action == "create":
            return OrderCreateSerializer
        if self.action in ["update_order"]:
            return OrderUpdateSerializer
        return OrderSerializer

    def get_permissions(self):
        if self.action in ["list", "retrieve", "create", "cancel_order", "accept_order", "confirm_payment", "update_shipping_status", "update_order", "customer_history"]:
            return [permissions.IsAuthenticated()]
        return [IsSalerOrManager()]

    def get_queryset(self):
        user = self.request.user
        queryset = super().get_queryset()
        mode = self.request.query_params.get("mode")

        if user.role == "customer" or mode == "mine":
            queryset = queryset.filter(customer=user).order_by("-created_at")
        elif user.role == "saler":
            if mode == "available":
                # Unassigned orders filtered by saler's branch
                branch = None
                try:
                    branch = user.staff_profile.branch
                except Exception:
                    pass
                if branch:
                    queryset = queryset.filter(saler__isnull=True).filter(
                        Q(pickup_branch=branch) | Q(pickup_branch__isnull=True)
                    ).order_by("created_at")
                else:
                    queryset = queryset.filter(saler__isnull=True).order_by("created_at")
            else:
                # mode=takeon or default: orders assigned to this saler
                queryset = queryset.filter(saler=user).order_by("-created_at")
        elif user.role == "branch_manager" :
            queryset = queryset.filter(saler__staff_profile__branch=user.branch).order_by("-created_at")
        elif user.role == "admin":
            queryset = queryset.order_by("-created_at")

        params = self.request.query_params
        from_date = params.get("from_date")
        to_date = params.get("to_date")
        order_status = params.get("status")
        payment_status = params.get("payment_status")
        delivery_method = params.get("delivery_method")
        shipping_status = params.get("shipping_status")

        if from_date:
            queryset = queryset.filter(created_at__date__gte=from_date)
        if to_date:
            queryset = queryset.filter(created_at__date__lte=to_date)
        if order_status:
            queryset = queryset.filter(status=order_status)
        if payment_status:
            queryset = queryset.filter(payment_status=payment_status)
        if delivery_method:
            queryset = queryset.filter(delivery_method=delivery_method)
        if shipping_status:
            queryset = queryset.filter(shipping_status=shipping_status)

        search = params.get("search")
        if search:
            queryset = queryset.filter(
                Q(customer_name__icontains=search) |
                Q(customer_phone__icontains=search) |
                Q(customer__first_name__icontains=search) |
                Q(customer__last_name__icontains=search) |
                Q(customer__username__icontains=search)
            )

        return queryset

    @action(methods=["patch"], detail=True, url_path="update")
    def update_order(self, request, pk=None):
        """Saler/manager c\u1eadp nh\u1eadt th\u00f4ng tin \u0111\u01a1n h\u00e0ng (status, giao h\u00e0ng, ...)."""
        order = self.get_object()

        if request.user.role == "customer":
            return Response({"error": "Kh\u00f4ng c\u00f3 quy\u1ec1n"}, status=status.HTTP_403_FORBIDDEN)

        serializer = OrderUpdateSerializer(order, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)

        prev_payment_status = order.payment_status
        serializer.save()
        order.refresh_from_db()

        # N\u1ebfu v\u1eeba chuy\u1ec3n sang paid, t\u1ea1o b\u1ea3o h\u00e0nh
        if prev_payment_status != "paid" and order.payment_status == "paid":
            create_order_invoice(order, staff=request.user, amount_paid=None)
            for item in order.order_items.all():
                Warranty.objects.get_or_create(
                    order=order,
                    product=item.product,
                    defaults={"end_date": timezone.now() + timedelta(days=item.product.warranty_period * 30)},
                )
            if order.customer:
                send_notification(
                    user=order.customer,
                    title="X\u00e1c nh\u1eadn thanh to\u00e1n",
                    message=f"\u0110\u01a1n h\u00e0ng #{order.id} \u0111\u00e3 \u0111\u01b0\u1ee3c x\u00e1c nh\u1eadn thanh to\u00e1n. B\u1ea3o h\u00e0nh \u0111\u00e3 k\u00edch ho\u1ea1t.",
                    notification_type="order",
                    metadata={"order_id": order.id},
                )

        # Notify shipping status change
        if "shipping_status" in request.data and order.customer:
            label = dict(Order.SHIPPING_STATUS_CHOICES).get(order.shipping_status, order.shipping_status)
            send_notification(
                user=order.customer,
                title="Tr\u1ea1ng th\u00e1i v\u1eadn chuy\u1ec3n \u0111\u00e3 c\u1eadp nh\u1eadt",
                message=f"\u0110\u01a1n h\u00e0ng #{order.id}: {label}.",
                notification_type="order",
                metadata={"order_id": order.id},
            )

        return Response(OrderSerializer(order).data)

    @action(methods=["post"], detail=True, url_path="cancel")
    def cancel_order(self, request, pk=None):
        order = self.get_object()

        if request.user.role == "customer" and order.customer_id != request.user.id:
            return Response({"error": "B\u1ea1n kh\u00f4ng c\u00f3 quy\u1ec1n h\u1ee7y \u0111\u01a1n h\u00e0ng n\u00e0y"}, status=status.HTTP_403_FORBIDDEN)

        if order.payment_status != "unpaid":
            return Response({"error": "Ch\u1ec9 c\u00f3 th\u1ec3 h\u1ee7y \u0111\u01a1n h\u00e0ng ch\u01b0a thanh to\u00e1n"}, status=status.HTTP_400_BAD_REQUEST)

        order.status = "cancelled"
        order.payment_status = "cancelled"
        order.save()

        OrderLog.objects.create(
            order=order, actor=request.user, action="cancelled",
            old_value="pending", new_value="cancelled",
        )

        if order.saler and order.saler.branch:
            for item in order.order_items.all():
                stock = ProductStock.objects.filter(product=item.product, branch=order.saler.branch).first()
                if stock:
                    stock.quantity += item.quantity
                    stock.save()

        if order.customer:
            send_notification(
                user=order.customer,
                title="\u0110\u01a1n h\u00e0ng \u0111\u00e3 b\u1ecb h\u1ee7y",
                message=f"\u0110\u01a1n h\u00e0ng #{order.id} c\u1ee7a b\u1ea1n \u0111\u00e3 b\u1ecb h\u1ee7y.",
                notification_type="order",
                metadata={"order_id": order.id},
            )

        return Response({"message": "\u0110\u00e3 h\u1ee7y \u0111\u01a1n h\u00e0ng"})

    @action(methods=["post"], detail=True, url_path="accept")
    def accept_order(self, request, pk=None):
        # Bypass role-filtered queryset: the order has no saler yet so it
        # would be filtered out by get_object() for a "saler" role user.
        order = get_object_or_404(Order, pk=pk, active=True)

        if request.user.role not in ["saler", "branch_manager", "admin"]:
            return Response({"error": "B\u1ea1n kh\u00f4ng c\u00f3 quy\u1ec1n nh\u1eadn \u0111\u01a1n h\u00e0ng"}, status=status.HTTP_403_FORBIDDEN)

        if order.saler_id:
            return Response({"error": "\u0110\u01a1n h\u00e0ng n\u00e0y \u0111\u00e3 \u0111\u01b0\u1ee3c nh\u1eadn b\u1edfi nh\u00e2n vi\u00ean kh\u00e1c"}, status=status.HTTP_400_BAD_REQUEST)

        if request.user.role == "saler" and not request.user.branch:
            return Response({"error": "Nh\u00e2n vi\u00ean b\u00e1n h\u00e0ng ch\u01b0a c\u00f3 chi nh\u00e1nh \u0111\u1ec3 nh\u1eadn \u0111\u01a1n"}, status=status.HTTP_400_BAD_REQUEST)

        order.saler = request.user
        order.status = "accepted"
        order.save(update_fields=["saler", "status", "updated_at"])

        OrderLog.objects.create(
            order=order, actor=request.user, action="accepted",
            old_value="pending", new_value="accepted",
        )

        if request.user.branch:
            for item in order.order_items.all():
                stock = ProductStock.objects.filter(product=item.product, branch=request.user.branch).first()
                if stock:
                    stock.quantity -= item.quantity
                    stock.save()

        if order.customer:
            send_notification(
                user=order.customer,
                title="\u0110\u01a1n h\u00e0ng \u0111\u00e3 \u0111\u01b0\u1ee3c nh\u1eadn",
                message=f"\u0110\u01a1n h\u00e0ng #{order.id} \u0111\u00e3 \u0111\u01b0\u1ee3c nh\u00e2n vi\u00ean {request.user.username} ti\u1ebfp nh\u1eadn.",
                notification_type="order",
                metadata={"order_id": order.id, "saler_id": request.user.id},
            )

        return Response({"message": "\u0110\u00e3 nh\u1eadn \u0111\u01a1n h\u00e0ng", "saler_id": request.user.id})

    @action(methods=["post"], detail=True, url_path="confirm-payment")
    def confirm_payment(self, request, pk=None):
        order = self.get_object()

        if request.user.role == "customer":
            return Response({"error": "Kh\u00f4ng c\u00f3 quy\u1ec1n"}, status=status.HTTP_403_FORBIDDEN)

        if order.payment_status != "unpaid":
            return Response({"error": "\u0110\u01a1n h\u00e0ng \u0111\u00e3 \u0111\u01b0\u1ee3c thanh to\u00e1n ho\u1eb7c \u0111\u00e3 h\u1ee7y"}, status=status.HTTP_400_BAD_REQUEST)

        amount_paid = request.data.get("amount_paid")

        order.payment_status = "paid"
        order.save()

        OrderLog.objects.create(
            order=order, actor=request.user, action="payment_confirmed",
            old_value="unpaid", new_value="paid",
        )

        create_order_invoice(order, staff=request.user, amount_paid=amount_paid)

        for item in order.order_items.all():
            Warranty.objects.get_or_create(
                order=order,
                product=item.product,
                defaults={"end_date": timezone.now() + timedelta(days=item.product.warranty_period * 30)},
            )

        if order.customer:
            send_notification(
                user=order.customer,
                title="X\u00e1c nh\u1eadn thanh to\u00e1n th\u00e0nh c\u00f4ng",
                message=f"\u0110\u01a1n h\u00e0ng #{order.id} \u0111\u00e3 \u0111\u01b0\u1ee3c x\u00e1c nh\u1eadn thanh to\u00e1n. B\u1ea3o h\u00e0nh \u0111\u00e3 \u0111\u01b0\u1ee3c k\u00edch ho\u1ea1t.",
                notification_type="order",
                metadata={"order_id": order.id},
            )

        return Response({"message": "X\u00e1c nh\u1eadn thanh to\u00e1n th\u00e0nh c\u00f4ng"})

    @action(methods=["post"], detail=True, url_path="update-shipping-status")
    def update_shipping_status(self, request, pk=None):
        order = self.get_object()
        new_status = request.data.get("shipping_status")
        tracking_number = request.data.get("tracking_number")

        if request.user.role == "customer":
            return Response({"error": "Kh\u00f4ng c\u00f3 quy\u1ec1n"}, status=status.HTTP_403_FORBIDDEN)

        valid_statuses = dict(Order.SHIPPING_STATUS_CHOICES).keys()
        if not new_status or new_status not in valid_statuses:
            return Response(
                {"error": f"shipping_status kh\u00f4ng h\u1ee3p l\u1ec7. C\u00e1c gi\u00e1 tr\u1ecb h\u1ee3p l\u1ec7: {list(valid_statuses)}"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        order.shipping_status = new_status
        if tracking_number is not None:
            order.tracking_number = tracking_number
        order.save()

        OrderLog.objects.create(
            order=order, actor=request.user, action="shipping_update",
            old_value=None, new_value=new_status,
        )

        status_label = dict(Order.SHIPPING_STATUS_CHOICES).get(new_status, new_status)
        if order.customer:
            send_notification(
                user=order.customer,
                title="Tr\u1ea1ng th\u00e1i v\u1eadn chuy\u1ec3n \u0111\u00e3 c\u1eadp nh\u1eadt",
                message=f"\u0110\u01a1n h\u00e0ng #{order.id} hi\u1ec7n \u0111ang \u1edf tr\u1ea1ng th\u00e1i: {status_label}."
                        + (f" M\u00e3 v\u1eadn \u0111\u01a1n: {tracking_number}." if tracking_number else ""),
                notification_type="order",
                metadata={"order_id": order.id, "shipping_status": new_status},
            )

        return Response({"message": f"\u0110\u00e3 c\u1eadp nh\u1eadt tr\u1ea1ng th\u00e1i v\u1eadn chuy\u1ec3n: {status_label}"})

    @action(methods=["get"], detail=False, url_path=r"history/(?P<customer_id>[^/.]+)")
    def customer_history(self, request, customer_id=None):
        if request.user.role == "customer" and str(request.user.id) != customer_id:
            return Response({"error": "Kh\u00f4ng c\u00f3 quy\u1ec1n"}, status=status.HTTP_403_FORBIDDEN)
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
        mode = self.request.query_params.get("mode")

        if user.role == "customer" or mode == "mine":
            queryset = queryset.filter(
                Q(order__customer=user) | Q(repair_ticket__customer=user)
            )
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


class OrderLogViewSet(viewsets.ReadOnlyModelViewSet):
    """Lịch sử thao tác đơn hàng — chỉ branch_manager và admin."""
    serializer_class = OrderLogSerializer
    pagination_class = BasePaginator
    permission_classes = [IsAdminOrBranchManager]

    def get_queryset(self):
        user = self.request.user
        qs = OrderLog.objects.select_related("order", "actor").all()
        if user.role == "branch_manager" and user.branch:
            qs = qs.filter(order__saler__staff_profile__branch=user.branch)
        order_id = self.request.query_params.get("order_id")
        if order_id:
            qs = qs.filter(order_id=order_id)
        return qs.order_by("-created_at")

