from django.db import models

from common.models import BaseModel
from apps.products.models import Product
from apps.users.models import User


class RepairTicket(BaseModel):
    REPAIR_STATUS_CHOICES = [
        ('reception', 'Tiếp nhận'),
        ('repairing', 'Đang sửa chữa'),
        ('completed', 'Hoàn thành'),
        ('cancelled', 'Đã hủy'),
    ]
    PAYMENT_STATUS_CHOICES = [
        ('unpaid', 'Chưa thanh toán'),
        ('paid', 'Đã thanh toán'),
        ('cancelled', 'Đã hủy'),
    ]
    customer = models.ForeignKey(User, on_delete=models.CASCADE, related_name='customer_repair_tickets')
    receptionist = models.ForeignKey(User, on_delete=models.CASCADE, related_name='receptionist_repair_tickets')
    product = models.ForeignKey(Product, on_delete=models.CASCADE, null=True, blank=True)
    product_description = models.TextField(null=True, blank=True)
    issue_decrpition = models.TextField(null=True, blank=True)
    estimated_cost = models.DecimalField(decimal_places=2, max_digits=15, null=True, blank=True)
    repair_status = models.CharField(max_length=20, choices=REPAIR_STATUS_CHOICES, default='reception')
    actual_cost = models.DecimalField(decimal_places=2, max_digits=15, null=True, blank=True)
    payment_status = models.CharField(max_length=20, choices=PAYMENT_STATUS_CHOICES, default='unpaid')

    def __str__(self):
        return f"Phiếu sửa chữa #{self.id} - {self.customer.username}"