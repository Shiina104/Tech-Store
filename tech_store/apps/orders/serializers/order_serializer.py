from datetime import timedelta

from django.db import transaction
from django.utils import timezone
from rest_framework import serializers

from apps.notifications.services import send_notification
from apps.orders.models import Order, OrderItem, Warranty
from apps.products.models import ProductStock
from apps.users.models import User


class OrderItemSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source="product.name", read_only=True)
    subtotal = serializers.SerializerMethodField()

    class Meta:
        model = OrderItem
        fields = ["id", "product", "product_name", "quantity", "price", "subtotal", "active"]
        read_only_fields = ["id"]

    def get_subtotal(self, obj):
        return obj.quantity * obj.price


class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(source="order_items", many=True, read_only=True)
    customer_username = serializers.SerializerMethodField()
    customer_display_name = serializers.SerializerMethodField()
    saler_name = serializers.SerializerMethodField()
    pickup_branch_name = serializers.CharField(source="pickup_branch.name", read_only=True)
    total_items = serializers.SerializerMethodField()

    class Meta:
        model = Order
        fields = [
            "id",
            "customer",
            "customer_username",
            "customer_display_name",
            "customer_name",
            "customer_phone",
            "saler",
            "saler_name",
            "total_amount",
            "status",
            "payment_status",
            "payment_method",
            "delivery_method",
            "pickup_branch",
            "pickup_branch_name",
            "shipping_address",
            "shipping_status",
            "tracking_number",
            "note",
            "items",
            "total_items",
            "active",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]

    def get_total_items(self, obj):
        return obj.order_items.count()

    def get_saler_name(self, obj):
        return obj.saler.username if obj.saler else None

    def get_customer_username(self, obj):
        return obj.customer.username if obj.customer else None

    def get_customer_display_name(self, obj):
        if obj.customer_name:
            return obj.customer_name
        if obj.customer:
            full = f"{obj.customer.first_name} {obj.customer.last_name}".strip()
            return full or obj.customer.username
        return "Khách vãng lai"


class OrderCreateSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(source="order_items", many=True, required=False)
    from_cart = serializers.BooleanField(write_only=True, default=False)

    class Meta:
        model = Order
        fields = [
            "id",
            "customer", "saler",
            "customer_name", "customer_phone",
            "items", "from_cart",
            "status", "payment_status", "payment_method",
            "delivery_method", "pickup_branch",
            "shipping_address", "shipping_status",
            "tracking_number", "note",
        ]
        read_only_fields = ["id"]
        extra_kwargs = {
            "customer": {"required": False},
            "saler": {"required": False},
            "status": {"required": False},
            "shipping_status": {"required": False},
        }

    def validate(self, data):
        from_cart = data.get("from_cart", False)
        items = data.get("order_items")
        delivery_method = data.get("delivery_method", "delivery")

        if not from_cart and not items:
            raise serializers.ValidationError(
                {"items": "Cần có ít nhất 1 sản phẩm hoặc sử dụng from_cart=true."}
            )
        if delivery_method == "delivery" and not data.get("shipping_address"):
            raise serializers.ValidationError(
                {"shipping_address": "Cần nhập địa chỉ giao hàng khi chọn giao hàng."}
            )
        if delivery_method == "pickup" and not data.get("pickup_branch"):
            raise serializers.ValidationError(
                {"pickup_branch": "Cần chọn chi nhánh khi chọn nhận tại quầy."}
            )
        return data

    @transaction.atomic
    def create(self, validated_data):
        from apps.orders.models import Cart

        request = self.context.get("request")
        request_user = getattr(request, "user", None)
        from_cart = validated_data.pop("from_cart", False)

        customer = validated_data.get("customer")
        saler = validated_data.get("saler")

        # Auto-assign customer if customer role
        if not customer and request_user and request_user.is_authenticated and request_user.role == "customer":
            customer = request_user
            validated_data["customer"] = customer

        # Auto-assign saler if saler role
        if request_user and request_user.is_authenticated and request_user.role == "saler" and not saler:
            validated_data["saler"] = request_user

        # Auto-populate customer_name / customer_phone from FK if not manually provided
        if customer:
            if not validated_data.get("customer_name"):
                full = f"{customer.first_name} {customer.last_name}".strip()
                validated_data["customer_name"] = full or customer.username
            if not validated_data.get("customer_phone"):
                validated_data["customer_phone"] = customer.phone

        # Resolve items: from cart or from request body
        cart = None
        if from_cart:
            if not customer:
                raise serializers.ValidationError(
                    {"from_cart": "Cần có customer khi dùng from_cart."}
                )
            cart = Cart.objects.filter(customer=customer).first()
            if not cart or not cart.cart_items.filter(active=True).exists():
                raise serializers.ValidationError({"from_cart": "Giỏ hàng trống."})
            items_data = [
                {"product": item.product, "quantity": item.quantity, "price": item.product.selling_price}
                for item in cart.cart_items.filter(active=True)
            ]
            validated_data.pop("order_items", None)
        else:
            items_data = validated_data.pop("order_items")

        order = Order.objects.create(total_amount=0, **validated_data)

        total_amount = 0
        for item_data in items_data:
            if from_cart:
                item = OrderItem.objects.create(
                    order=order,
                    product=item_data["product"],
                    quantity=item_data["quantity"],
                    price=item_data["price"],
                )
            else:
                item = OrderItem.objects.create(order=order, **item_data)
            total_amount += item.quantity * item.price

            if order.saler and order.saler.branch:
                stock = ProductStock.objects.filter(product=item.product, branch=order.saler.branch).first()
                if stock:
                    stock.quantity -= item.quantity
                    stock.save()

        order.total_amount = total_amount
        order.save()

        # Clear cart after checkout
        if from_cart and cart:
            cart.cart_items.all().delete()

        # Create warranties if already paid
        if order.payment_status == "paid":
            for item in order.order_items.all():
                Warranty.objects.create(
                    order=order,
                    product=item.product,
                    end_date=timezone.now() + timedelta(days=item.product.warranty_period * 30),
                )

        if order.customer:
            send_notification(
                user=order.customer,
                title="Đơn hàng đã được tạo",
                message=f"Đơn hàng #{order.id} của bạn đã được tạo thành công. Tổng tiền: {order.total_amount}.",
                notification_type="order",
                metadata={"order_id": order.id},
            )

        return order


class OrderUpdateSerializer(serializers.ModelSerializer):
    """Dùng cho saler/manager PATCH đơn hàng (status, thông tin giao hàng, ...)."""

    class Meta:
        model = Order
        fields = [
            "status", "payment_status", "payment_method",
            "delivery_method", "pickup_branch",
            "shipping_address", "shipping_status", "tracking_number",
            "customer_name", "customer_phone", "note",
        ]

    def validate(self, data):
        delivery_method = data.get("delivery_method") or (self.instance.delivery_method if self.instance else None)
        if delivery_method == "delivery" and "shipping_address" in data and not data["shipping_address"]:
            raise serializers.ValidationError(
                {"shipping_address": "Cần nhập địa chỉ giao hàng."}
            )
        if delivery_method == "pickup" and "pickup_branch" in data and not data["pickup_branch"]:
            raise serializers.ValidationError(
                {"pickup_branch": "Cần chọn chi nhánh khi chọn nhận tại quầy."}
            )
        return data


class WarrantySerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source="product.name", read_only=True)
    days_remaining = serializers.SerializerMethodField()

    class Meta:
        model = Warranty
        fields = ["id", "order", "repair_ticket", "product", "product_name", "start_date", "end_date", "days_remaining", "active"]
        read_only_fields = ["id", "start_date"]

    def get_days_remaining(self, obj):
        now = timezone.now()
        if obj.end_date and obj.end_date > now:
            return (obj.end_date - now).days
        return 0
