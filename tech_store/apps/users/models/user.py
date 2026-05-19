from django.db import models

from django.contrib.auth.models import AbstractUser
from django.core.exceptions import ObjectDoesNotExist
from cloudinary.models import CloudinaryField


class User(AbstractUser):
    ROLE_CHOICES = [
        ('customer', 'Khách hàng'),
        ('saler', 'Nhân viên bán hàng'),
        ('receptionist', 'Nhân viên tiếp tân'),
        ('technician', 'Kỹ thuật viên'),
        ('branch_manager', 'Quản lý chi nhánh'),
        ('admin', 'Tổng quản lý'),
    ]
    role = models.CharField(max_length=20, choices=ROLE_CHOICES, default='customer')
    phone = models.CharField(max_length=15, null=True, blank=True)
    address = models.TextField(null=True, blank=True)
    avatar = CloudinaryField('avatar', folder='avatars', null=True, blank=True)
    last_login = models.DateTimeField(null=True, blank=True)
    date_joined = models.DateTimeField(auto_now_add=True)

    @property
    def branch(self):
        try:
            return self.staff_profile.branch
        except (AttributeError, ObjectDoesNotExist):
            return None

    def __str__(self):
        return self.username