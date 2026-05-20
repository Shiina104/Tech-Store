from django.db import models

from common.models import BaseModel
from apps.users.models import User
from .order import Order


class OrderLog(BaseModel):
    ACTION_CHOICES = [
        ('created', 'Tạo đơn hàng'),
        ('accepted', 'Nhận đơn hàng'),
        ('status_change', 'Thay đổi trạng thái'),
        ('payment_confirmed', 'Xác nhận thanh toán'),
        ('shipping_update', 'Cập nhật vận chuyển'),
        ('cancelled', 'Hủy đơn hàng'),
    ]

    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name='order_logs')
    actor = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='actor_order_logs')
    action = models.CharField(max_length=30, choices=ACTION_CHOICES)
    old_value = models.CharField(max_length=200, null=True, blank=True)
    new_value = models.CharField(max_length=200, null=True, blank=True)
    note = models.TextField(null=True, blank=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"OrderLog #{self.id} - {self.get_action_display()} - Order #{self.order_id}"
