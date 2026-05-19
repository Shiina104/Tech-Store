from django.db import models

from common.models import BaseModel
from apps.products.models import Product
from .order import Order
from dateutil.relativedelta import relativedelta


class Warranty(BaseModel):
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name='order_warranties', null=True, blank=True)
    repair_ticket = models.ForeignKey(
        'repairs.RepairTicket',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='repair_warranties',
    )
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name='product_warranties')
    start_date = models.DateTimeField(auto_now_add=True)
    end_date = models.DateTimeField(null=True, blank=True)

    def save(self, *args, **kwargs):
        if not self.end_date:
            self.end_date = self.start_date + relativedelta(months=self.product.warranty_period)
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.start_date} đến {self.end_date}"