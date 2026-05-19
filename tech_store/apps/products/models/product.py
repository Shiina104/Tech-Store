from django.db import models

from cloudinary.models import CloudinaryField
from common.models import BaseModel
from .category import Category


class Product(BaseModel):
    name = models.CharField(max_length=100, blank=False)
    category = models.ForeignKey(Category, on_delete=models.CASCADE, related_name='products')
    warranty_period = models.IntegerField(default=12)  # months
    description = models.TextField(null=True, blank=True)
    price = models.DecimalField(decimal_places=2, max_digits=15)
    selling_price = models.DecimalField(decimal_places=2, max_digits=15)

    def __str__(self):
        return self.name
    

class ProductImage(BaseModel):
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name='product_images')
    image = CloudinaryField('image', folder='products', blank=False)

    def __str__(self):
        return self.image.url


class ProductDetail(BaseModel):
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name='product_details')
    name = models.CharField(max_length=100, blank=False)
    description = models.TextField(null=True, blank=True)

    def __str__(self):
        return self.name