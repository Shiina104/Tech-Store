from django.db import models
from django.utils import timezone

from common.models import BaseModel
from apps.users.models import User
from apps.users.models import Branch


class QueueTicket(BaseModel):
    QUEUE_STATUS_CHOICES = [
        ('waiting', 'Đang chờ'),
        ('calling', 'Đang gọi'),
        ('serving', 'Đang phục vụ'),
        ('completed', 'Hoàn thành'),
        ('cancelled', 'Đã hủy'),
    ]
    # customer is nullable to support walk-in guests
    customer = models.ForeignKey(User, on_delete=models.SET_NULL, related_name='customer_queue_tickets', null=True, blank=True)
    customer_name = models.CharField(max_length=200, null=True, blank=True)
    customer_phone = models.CharField(max_length=20, null=True, blank=True)
    branch = models.ForeignKey(Branch, on_delete=models.CASCADE, related_name='branch_queue_tickets')
    receptionist = models.ForeignKey(User, on_delete=models.SET_NULL, related_name='receptionist_queue_tickets', null=True, blank=True)
    queue_number = models.IntegerField(blank=False)
    status = models.CharField(max_length=20, choices=QUEUE_STATUS_CHOICES, default='waiting')
    call_time = models.DateTimeField(null=True, blank=True)
    start_service_time = models.DateTimeField(null=True, blank=True)
    end_service_time = models.DateTimeField(null=True, blank=True)
    service_duration = models.DurationField(null=True, blank=True)
    notes = models.TextField(null=True, blank=True)

    def save(self, *args, **kwargs):
        if self.status == 'calling' and self.call_time is None:
            self.call_time = timezone.now()
        if self.status == 'serving' and self.start_service_time is None:
            self.start_service_time = timezone.now()
        if self.status == 'completed' and self.end_service_time is None:
            self.end_service_time = timezone.now()
            if self.start_service_time:
                self.service_duration = self.end_service_time - self.start_service_time

        if not self.queue_number:
            last = QueueTicket.objects.filter(branch=self.branch).order_by('-queue_number').first()
            self.queue_number = (last.queue_number + 1) if last else 1

        super().save(*args, **kwargs)

    def __str__(self):
        name = self.customer_name or (self.customer.username if self.customer else 'Khách')
        return f"QueueTicket #{self.queue_number} - {name}"