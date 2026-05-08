from django.db import models

from common.models import BaseModel
from apps.users.models import User
from .repair_ticket import RepairTicket


class WorkLog(BaseModel):
    technician = models.ForeignKey(User, on_delete=models.CASCADE, related_name='technician_work_logs')
    repair_ticket = models.ForeignKey(RepairTicket, on_delete=models.CASCADE, related_name='repair_ticket_work_logs')
    start_date = models.DateTimeField(auto_now_add=True)
    end_date = models.DateTimeField(null=True, blank=True)

    def __str__(self):
        return f"WorkLog #{self.id} - {self.technician.username}"