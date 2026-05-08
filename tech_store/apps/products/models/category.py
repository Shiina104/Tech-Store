from django.db import models

from common.models import BaseModel


class Category(BaseModel):
    name = models.CharField(max_length=100, blank=False)
    description = models.TextField(null=True, blank=True)

    def __str__(self):
        return self.name