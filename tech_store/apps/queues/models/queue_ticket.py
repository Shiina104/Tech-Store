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
    customer = models.ForeignKey(User, on_delete=models.CASCADE, related_name='customer_queue_tickets')
    branch = models.ForeignKey(Branch, on_delete=models.CASCADE, related_name='branch_queue_tickets')
    receptionist = models.ForeignKey(User, on_delete=models.CASCADE, related_name='receptionist_queue_tickets', null=True, blank=True)
    queue_number = models.IntegerField(blank=False)
    status = models.CharField(max_length=20, choices=QUEUE_STATUS_CHOICES, default='waiting')
    call_time = models.DateTimeField(null=True, blank=True)
    start_service_time = models.DateTimeField(null=True, blank=True)
    end_service_time = models.DateTimeField(null=True, blank=True)
    service_duration = models.DurationField(null=True, blank=True)
    notes = models.TextField(null=True, blank=True)

    def save(self, *args, **kwargs):
        if self.status == 'serving' and self.start_service_time is None:
            self.start_service_time = timezone.now()
        elif self.status == 'completed' and self.end_service_time is None:
            self.end_service_time = timezone.now()
            if self.start_service_time:
                self.service_duration = self.end_service_time - self.start_service_time

        if not self.queue_number:
            last = QueueTicket.objects.filter(branch=self.branch).order_by('-queue_number').first()
            self.queue_number = (last.queue_number + 1) if last else 1

        super().save(*args, **kwargs)

    def __str__(self):
        return f"QueueTicket #{self.queue_number} - {self.customer.username}"