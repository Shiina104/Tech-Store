from django.db import models

from common.models import BaseModel
from apps.users.models import Branch
from .product import Product


class ProductStock(BaseModel):
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name='product_stocks')
    branch = models.ForeignKey(Branch, on_delete=models.CASCADE, related_name='branch_stocks')
    quantity = models.IntegerField(default=0, blank=False)

    class Meta:
        unique_together = ('product', 'branch')

    def __str__(self):
        return self.product.name + " " + str(self.quantity)