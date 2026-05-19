from django.db import models

from common.models import BaseModel
from apps.products.models import Product
from apps.users.models import User


class Order(BaseModel):
    ORDER_STATUS_CHOICES = [
        ('pending', 'Chờ xử lý'),
        ('accepted', 'Đã chấp nhận'),
        ('completed', 'Hoàn thành'),
        ('cancelled', 'Đã hủy'),
    ]
    PAYMENT_STATUS_CHOICES = [
        ('unpaid', 'Chưa thanh toán'),
        ('paid', 'Đã thanh toán'),
        ('cancelled', 'Đã hủy'),
    ]
    PAYMENT_METHOD_CHOICES = [
        ('cod', 'Thanh toán khi nhận hàng'),
        ('bank_transfer', 'Chuyển khoản ngân hàng'),
        ('cash', 'Tiền mặt tại quầy'),
    ]
    SHIPPING_STATUS_CHOICES = [
        ('pending', 'Chờ xử lý'),
        ('packing', 'Đang đóng gói'),
        ('shipping', 'Đang vận chuyển'),
        ('delivered', 'Đã giao hàng'),
        ('failed', 'Giao hàng thất bại'),
    ]
    DELIVERY_METHOD_CHOICES = [
        ('delivery', 'Giao hàng'),
        ('pickup', 'Nhận tại quầy'),
    ]
    
    # customer nullable để saler tạo đơn vãng lai không có tài khoản
    customer = models.ForeignKey(User, on_delete=models.CASCADE, related_name='customer_orders', null=True, blank=True)
    saler = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='saler_orders')
    customer_name = models.CharField(max_length=255, null=True, blank=True)
    customer_phone = models.CharField(max_length=20, null=True, blank=True)
    total_amount = models.DecimalField(decimal_places=2, max_digits=15)
    status = models.CharField(max_length=20, choices=ORDER_STATUS_CHOICES, default='pending')
    payment_status = models.CharField(max_length=20, choices=PAYMENT_STATUS_CHOICES, default='unpaid')
    payment_method = models.CharField(max_length=20, choices=PAYMENT_METHOD_CHOICES, default='cod')
    delivery_method = models.CharField(max_length=20, choices=DELIVERY_METHOD_CHOICES, default='delivery')
    pickup_branch = models.ForeignKey('users.Branch', on_delete=models.SET_NULL, null=True, blank=True, related_name='pickup_orders')
    shipping_address = models.TextField(null=True, blank=True)
    shipping_status = models.CharField(max_length=20, choices=SHIPPING_STATUS_CHOICES, default='pending')
    tracking_number = models.CharField(max_length=100, null=True, blank=True)
    note = models.TextField(null=True, blank=True)

    def __str__(self):
        display = self.customer_name or (self.customer.username if self.customer else 'Khách vãng lai')
        return f"Order #{self.id} - {display}"
    


class OrderItem(BaseModel):
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name='order_items')
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name='product_order_items')
    quantity = models.IntegerField(default=1, blank=False)
    price = models.DecimalField(decimal_places=2, max_digits=15, default=0)

    def save(self, *args, **kwargs):
        if not self.price:
            self.price = self.product.selling_price
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.quantity} x {self.product.name}"