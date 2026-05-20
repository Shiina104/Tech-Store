from django.db import models

from common.models import BaseModel
from apps.products.models import Product
from apps.users.models import User, Branch


class RepairTicket(BaseModel):
    REPAIR_STATUS_CHOICES = [
        ('reception', 'Tiếp nhận'),
        ('repairing', 'Đang sửa chữa'),
        ('repaired', 'Đã sửa xong'),
        ('completed', 'Hoàn thành'),
        ('cancelled', 'Đã hủy'),
    ]
    PAYMENT_STATUS_CHOICES = [
        ('unpaid', 'Chưa thanh toán'),
        ('paid', 'Đã thanh toán'),
        ('cancelled', 'Đã hủy'),
    ]
    branch = models.ForeignKey(Branch, on_delete=models.SET_NULL, null=True, blank=True, related_name='branch_repair_tickets')
    customer = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='customer_repair_tickets')
    customer_name = models.CharField(max_length=200, null=True, blank=True)
    customer_phone = models.CharField(max_length=20, null=True, blank=True)
    receptionist = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='receptionist_repair_tickets')
    technician = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='technician_repair_tickets')
    product = models.ForeignKey(Product, on_delete=models.SET_NULL, null=True, blank=True)
    product_description = models.TextField(null=True, blank=True)
    issue_description = models.TextField(null=True, blank=True)
    estimated_cost = models.DecimalField(decimal_places=2, max_digits=15, null=True, blank=True)
    repair_status = models.CharField(max_length=20, choices=REPAIR_STATUS_CHOICES, default='reception')
    actual_cost = models.DecimalField(decimal_places=2, max_digits=15, null=True, blank=True)
    payment_status = models.CharField(max_length=20, choices=PAYMENT_STATUS_CHOICES, default='unpaid')

    def __str__(self):
        name = self.customer_name or (self.customer.username if self.customer else "Khách vãng lai")
        return f"Phiếu sửa chữa #{self.id} - {name}"