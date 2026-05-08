from django.db import models

from common.models import BaseModel

from .branch import Branch
from .user import User


class StaffProfile(BaseModel):
    GENDER_CHOICES = [
        ("male", "Male"),
        ("female", "Female"),
        ("other", "Other"),
    ]
    POSITION_CHOICES = [
        ("saler", "Saler"),
        ("technician", "Technician"),
        ("receptionist", "Receptionist"),
        ("manager", "Manager"),
    ]
    WORKING_METHOD_CHOICES = [
        ("part_time", "Part time"),
        ("full_time", "Full time"),
    ]
    EMPLOYMENT_STATUS_CHOICES = [
        ("working", "Working"),
        ("resigned", "Resigned"),
        ("suspended", "Suspended"),
        ("maternity_leave", "Maternity leave"),
    ]

    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name="staff_profile")
    branch = models.ForeignKey(Branch, on_delete=models.SET_NULL, null=True, blank=True, related_name="staff_profiles")
    employee_code = models.CharField(max_length=50, unique=True)
    full_name = models.CharField(max_length=255, null=True, blank=True)
    gender = models.CharField(max_length=10, choices=GENDER_CHOICES, default="other")
    birthday = models.DateField(null=True, blank=True)
    address = models.TextField(null=True, blank=True)
    position = models.CharField(max_length=20, choices=POSITION_CHOICES, null=True, blank=True)
    department = models.CharField(max_length=100, null=True, blank=True)
    branch_joined_date = models.DateField(null=True, blank=True)
    hire_date = models.DateField(null=True, blank=True)
    working_methods = models.CharField(max_length=20, choices=WORKING_METHOD_CHOICES, null=True, blank=True)
    employment_status = models.CharField(max_length=20, choices=EMPLOYMENT_STATUS_CHOICES, default="working")
    base_salary = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    allowance = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    bonus = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    work_shift = models.CharField(max_length=100, null=True, blank=True)
    working_start_time = models.TimeField(null=True, blank=True)
    working_end_time = models.TimeField(null=True, blank=True)

    def __str__(self):
        return f"{self.user.username} - {self.employee_code}"