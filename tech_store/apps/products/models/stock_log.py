from django.db import models

from common.models import BaseModel
from apps.users.models import User


class StockLog(BaseModel):
    CHANGE_TYPE_CHOICES = [
        ('import', 'Nhập hàng'),
        ('export', 'Xuất hàng'),
        ('transfer_in', 'Điều chuyển nhận'),
        ('transfer_out', 'Điều chuyển gửi'),
        ('sale', 'Bán hàng'),
        ('sale_cancel', 'Hủy đơn hoàn kho'),
        ('manual', 'Cập nhật thủ công'),
    ]

    product = models.ForeignKey('products.Product', on_delete=models.CASCADE, related_name='stock_logs')
    branch = models.ForeignKey('users.Branch', on_delete=models.CASCADE, related_name='stock_logs')
    change_type = models.CharField(max_length=20, choices=CHANGE_TYPE_CHOICES)
    quantity_before = models.IntegerField()
    quantity_change = models.IntegerField()  # dương = tăng, âm = giảm
    quantity_after = models.IntegerField()
    note = models.TextField(null=True, blank=True)
    created_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='stock_logs')

    def __str__(self):
        return f"{self.get_change_type_display()} | {self.product} | {self.branch} | {self.quantity_change:+d}"
