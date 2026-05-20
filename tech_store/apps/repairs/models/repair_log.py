from django.db import models

from common.models import BaseModel
from apps.users.models import User
from .repair_ticket import RepairTicket


class RepairLog(BaseModel):
    ACTION_CHOICES = [
        ('created', 'Tiếp nhận phiếu'),
        ('accepted', 'Kỹ thuật viên nhận việc'),
        ('status_change', 'Thay đổi trạng thái'),
        ('payment_confirmed', 'Xác nhận thanh toán'),
        ('cancelled', 'Hủy phiếu'),
    ]

    repair_ticket = models.ForeignKey(RepairTicket, on_delete=models.CASCADE, related_name='repair_logs')
    actor = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='actor_repair_logs')
    action = models.CharField(max_length=30, choices=ACTION_CHOICES)
    old_value = models.CharField(max_length=200, null=True, blank=True)
    new_value = models.CharField(max_length=200, null=True, blank=True)
    note = models.TextField(null=True, blank=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"RepairLog #{self.id} - {self.get_action_display()} - Ticket #{self.repair_ticket_id}"
