from django.utils import timezone

from django.db import models

from common.models import BaseModel
from apps.users.models import User

# Create your models here.
class Notification(BaseModel):
    NOTIFICATION_TYPE_CHOICES = [
        ('order', 'Đơn hàng'),
        ('queue', 'Hàng đợi'),
        ('repair', 'Sửa chữa'),
        ('warranty', 'Bảo hành'),
        ('system', 'Hệ thống')
    ]
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='notifications')
    title = models.CharField(max_length=200, blank=False)
    message = models.TextField(blank=False)
    notification_type = models.CharField(max_length=20, choices=NOTIFICATION_TYPE_CHOICES)
    is_read = models.BooleanField(default=False)
    read_at = models.DateTimeField(null=True, blank=True)
    link = models.URLField(null=True, blank=True)
    metadata = models.JSONField(null=True, blank=True)

    def mark_as_read(self):
        self.is_read = True
        self.read_at = timezone.now()
        self.save()

    def __str__(self):
        return self.title