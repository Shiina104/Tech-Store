from django.db import models

from common.models import BaseModel
from apps.products.models import Product
from apps.users.models import User


class Order(BaseModel):
    PAYMENT_STATUS_CHOICES = [
        ('unpaid', 'Chưa thanh toán'),
        ('paid', 'Đã thanh toán'),
        ('completed', 'Hoàn thành'),
        ('cancelled', 'Đã hủy'),
    ]
    SHIPPING_STATUS_CHOICES = [
        ('pending', 'Chờ xử lý'),
        ('packing', 'Đang đóng gói'),
        ('shipping', 'Đang vận chuyển'),
        ('delivered', 'Đã giao hàng'),
        ('failed', 'Giao hàng thất bại'),
    ]
    customer = models.ForeignKey(User, on_delete=models.CASCADE, related_name='customer_orders')
    saler = models.ForeignKey(User, on_delete=models.CASCADE, related_name='saler_orders')
    total_amount = models.DecimalField(decimal_places=2, max_digits=15)
    payment_status = models.CharField(max_length=20, choices=PAYMENT_STATUS_CHOICES, default='unpaid')
    shipping_address = models.TextField(null=True, blank=True)
    shipping_status = models.CharField(max_length=20, choices=SHIPPING_STATUS_CHOICES, default='pending')

    def __str__(self):
        return f"Order #{self.id} - {self.customer.username}"
    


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