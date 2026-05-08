from datetime import timedelta

from django.db import transaction
from django.utils import timezone
from rest_framework import serializers

from apps.orders.models import Order, OrderItem, Warranty
from apps.products.models import ProductStock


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
    customer_name = serializers.CharField(source="customer.username", read_only=True)
    saler_name = serializers.CharField(source="saler.username", read_only=True)
    total_items = serializers.SerializerMethodField()

    class Meta:
        model = Order
        fields = [
            "id",
            "customer",
            "customer_name",
            "saler",
            "saler_name",
            "total_amount",
            "payment_status",
            "shipping_status",
            "shipping_address",
            "items",
            "total_items",
            "active",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]

    def get_total_items(self, obj):
        return obj.order_items.count()


class OrderCreateSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True)

    class Meta:
        model = Order
        fields = ["customer", "saler", "items", "payment_status", "shipping_status", "shipping_address"]

    @transaction.atomic
    def create(self, validated_data):
        items_data = validated_data.pop("items")
        order = Order.objects.create(**validated_data)

        total_amount = 0
        for item_data in items_data:
            item = OrderItem.objects.create(order=order, **item_data)
            total_amount += item.quantity * item.price

            stock = ProductStock.objects.filter(product=item.product, branch=order.saler.branch).first()
            if stock:
                stock.quantity -= item.quantity
                stock.save()

        order.total_amount = total_amount
        order.save()

        if order.payment_status == "paid":
            for item in order.order_items.all():
                Warranty.objects.create(
                    order=order,
                    product=item.product,
                    end_date=timezone.now() + timedelta(days=item.product.warranty_period * 30),
                )

        return order


class WarrantySerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source="product.name", read_only=True)
    days_remaining = serializers.SerializerMethodField()

    class Meta:
        model = Warranty
        fields = ["id", "order", "product", "product_name", "start_date", "end_date", "days_remaining", "active"]
        read_only_fields = ["id", "start_date"]

    def get_days_remaining(self, obj):
        now = timezone.now()
        if obj.end_date and obj.end_date > now:
            return (obj.end_date - now).days
        return 0
