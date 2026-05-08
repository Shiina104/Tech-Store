from django.db import models

from common.models import BaseModel


class Branch(BaseModel):
    name = models.CharField(max_length=100, blank=False)
    address = models.TextField(blank=False)
    phone = models.CharField(max_length=15, blank=False)
    email = models.EmailField(null=True, blank=True)
    opening_hours = models.CharField(max_length=100, null=True, blank=True)

    def __str__(self):
        return self.name


