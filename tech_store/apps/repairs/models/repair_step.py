from django.db import models

from common.models import BaseModel
from apps.products.models import Product
from .work_log import WorkLog


class RepairStep(BaseModel):
    work_log = models.ForeignKey(WorkLog, on_delete=models.CASCADE, related_name='repair_steps')
    step_description = models.TextField(null=True, blank=True)
    device_status = models.TextField(null=True, blank=True)

    def __str__(self):
        return self.step_description


class RepairStepUse(BaseModel):
    step = models.ForeignKey(RepairStep, on_delete=models.CASCADE, related_name='repair_step_uses')
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name='product_repair_step_uses')
    price = models.DecimalField(decimal_places=2, max_digits=15)
    quantity = models.IntegerField(default=1, blank=False)

    def save(self, *args, **kwargs):
        if not self.price:
            self.price = self.product.selling_price
        super().save(*args, **kwargs)

    def __str__(self):
        return self.product.name + " " + str(self.quantity)