from django.db import models

from common.models import BaseModel
from apps.users.models import User


class Invoice(BaseModel):
    INVOICE_TYPE_CHOICES = [
        ('order', 'Đơn hàng'),
        ('repair', 'Phiếu sửa chữa'),
    ]

    invoice_type = models.CharField(max_length=10, choices=INVOICE_TYPE_CHOICES)
    order = models.OneToOneField('orders.Order', on_delete=models.SET_NULL, null=True, blank=True, related_name='invoice')
    repair_ticket = models.OneToOneField('repairs.RepairTicket', on_delete=models.SET_NULL, null=True, blank=True, related_name='invoice')
    customer = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='customer_invoices',)
    customer_name = models.CharField(max_length=255, null=True, blank=True)
    customer_phone = models.CharField(max_length=20, null=True, blank=True)
    staff = models.ForeignKey(User, on_delete=models.SET_NULL,null=True, blank=True, related_name='staff_invoices',)

    total_amount = models.DecimalField(max_digits=15, decimal_places=2, default=0)
    amount_paid = models.DecimalField(max_digits=15, decimal_places=2, default=0)
    change_amount = models.DecimalField(max_digits=15, decimal_places=2, default=0)
    cost_amount = models.DecimalField(max_digits=15, decimal_places=2, default=0)
    profit = models.DecimalField(max_digits=15, decimal_places=2, default=0)

    note = models.TextField(null=True, blank=True)

    def __str__(self):
        ref = f"Order #{self.order_id}" if self.order_id else f"Repair #{self.repair_ticket_id}"
        return f"Invoice #{self.id} - {ref}"
