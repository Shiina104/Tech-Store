from django.db import models

from common.models import BaseModel
from apps.users.models import User
from .queue_ticket import QueueTicket


class QueueLog(BaseModel):
    ACTION_CHOICES = [
        ('call', 'Đang gọi'),
        ('start', 'Bắt đầu phục vụ'),
        ('complete', 'Hoàn thành'),
        ('skip', 'Bỏ qua'),
        ('cancel', 'Hủy bỏ'),
    ]
    receptionist = models.ForeignKey(User, on_delete=models.CASCADE, related_name='receptionist_queue_logs')
    queue_ticket = models.ForeignKey(QueueTicket, on_delete=models.CASCADE, related_name='queue_logs')
    action = models.CharField(max_length=20, choices=ACTION_CHOICES)
    action_time = models.DateTimeField(auto_now_add=True)
    notes = models.TextField(null=True, blank=True)

    def __str__(self):
        return f"QueueLog #{self.id} - {self.action}"