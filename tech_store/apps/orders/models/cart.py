from django.db import models

from common.models import BaseModel
from apps.products.models import Product
from apps.users.models import User


class Cart(BaseModel):
    customer = models.OneToOneField(User, on_delete=models.CASCADE, related_name='cart')

    def __str__(self):
        return f"Cart of {self.customer.username}"


class CartItem(BaseModel):
    cart = models.ForeignKey(Cart, on_delete=models.CASCADE, related_name='cart_items')
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name='cart_items')
    quantity = models.PositiveIntegerField(default=1)

    class Meta:
        unique_together = ('cart', 'product')

    @property
    def subtotal(self):
        return self.quantity * self.product.selling_price

    def __str__(self):
        return f"{self.quantity} x {self.product.name} in {self.cart}"
