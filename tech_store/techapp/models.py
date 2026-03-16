import datetime
from django.contrib.auth.models import AbstractUser
from django.db import models

# Create your models here.
class User(AbstractUser):
    ROLE_CHOICES = [
        ('customer', 'Khách hàng'),
        ('saler', 'Nhân viên bán hàng'),
        ('receptionist', 'Nhân viên tiếp tân'),
        ('technician', 'Kỹ thuật viên'),
        ('branch_manager', 'Quản lý chi nhánh'),
        ('admin', 'Quản trị viên'),
    ]
    role = models.CharField(max_length=20, choices=ROLE_CHOICES, default='customer')
    branch = models.ForeignKey('Branch', on_delete=models.SET_NULL, null=True, blank=True)
    phone = models.CharField(max_length=15, blank=True)
    avatar = models.ImageField(upload_to='avatars/', null=True, blank=True)


class BaseModel(models.Model):
    active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        abstract = True


class Branch(BaseModel):
    name = models.CharField(max_length=100)
    address = models.TextField()
    phone = models.CharField(max_length=15)
    email = models.EmailField(blank=True)
    opening_hours = models.CharField(max_length=100, blank=True)

    def __str__(self):
        return self.name


class ProductCategory(BaseModel):
    name = models.CharField(max_length=100)
    description = models.TextField(blank=True)

    def __str__(self):
        return self.name

class Product(BaseModel):
    name = models.CharField(max_length=100)
    category = models.ForeignKey(ProductCategory, on_delete=models.CASCADE)
    warranty_period = models.IntegerField(default=12)  # months
    description = models.TextField(blank=True)
    price = models.DecimalField(decimal_places=2, max_digits=15)
    selling_price = models.DecimalField(decimal_places=2, max_digits=15)

    def __str__(self):
        return self.name


class ProductImage(BaseModel):
    product = models.ForeignKey(Product, on_delete=models.CASCADE)
    image = models.ImageField(upload_to='products/%Y/%m/', blank=True)

    def __str__(self):
        return self.image.name


class ProductDetail(BaseModel):
    product = models.ForeignKey(Product, on_delete=models.CASCADE)
    name = models.CharField(max_length=100)
    description = models.TextField(blank=True)

    def __str__(self):
        return self.name


class ProductStock(BaseModel):
    product = models.ForeignKey(Product, on_delete=models.CASCADE)
    branch = models.ForeignKey(Branch, on_delete=models.CASCADE)
    quantity = models.IntegerField()

    def __str__(self):
        return self.product.name + " " + str(self.quantity)


class Order(BaseModel):
    STATUS_CHOICES = [
        ('unpaid', 'Chưa thanh toán'),
        ('paid', 'Đã thanh toán'),
        ('completed', 'Hoàn thành'),
        ('cancelled', 'Đã hủy'),
    ]
    customer = models.ForeignKey(User, on_delete=models.CASCADE, related_name='customer_orders')
    saler = models.ForeignKey(User, on_delete=models.CASCADE, related_name='saler_orders')
    total_amount = models.DecimalField(decimal_places=2, max_digits=15)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='unpaid')


class OrderItem(BaseModel):
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name='items')
    product = models.ForeignKey(Product, on_delete=models.CASCADE)
    quantity = models.IntegerField()
    price = models.DecimalField(decimal_places=2, max_digits=15)

    def __str__(self):
        return f"{self.quantity} x {self.product.name}"


class Warranty(BaseModel):
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name='warranties')
    product = models.ForeignKey(Product, on_delete=models.CASCADE)
    start_date = models.DateTimeField(auto_now_add=True)
    end_date = models.DateTimeField(default=datetime.datetime.now, null=True, blank=True)

    def __str__(self):
        return f"{self.start_date} đến {self.end_date}"


class RepairTicket(BaseModel):
    REPAIR_STATUS_CHOICES = [
        ('reception', 'Tiếp nhận'),
        ('repairing', 'Đang sửa chữa'),
        ('completed', 'Hoàn thành'),
        ('cancelled', 'Đã hủy'),
    ]
    PAID_STATUS_CHOICES = [
        ('unpaid', 'Chưa thanh toán'),
        ('paid', 'Đã thanh toán'),
        ('cancelled', 'Đã hủy'),
    ]
    customer = models.ForeignKey(User, on_delete=models.CASCADE, related_name='customer_repair_tickets')
    receptionist = models.ForeignKey(User, on_delete=models.CASCADE, related_name='receptionist_repair_tickets')
    product = models.ForeignKey(Product, on_delete=models.CASCADE, null=True, blank=True)
    product_decription = models.TextField(blank=True)
    repair_status = models.CharField(max_length=20, choices=REPAIR_STATUS_CHOICES, default='reception')
    issue_decrpition = models.TextField(blank=True)
    estimated_cost = models.DecimalField(max_digits=15, decimal_places=2, null=True, blank=True)
    actual_cost = models.DecimalField(max_digits=15, decimal_places=2, null=True, blank=True)
    paid_status = models.CharField(max_length=20, choices=PAID_STATUS_CHOICES, default='unpaid')

    def __str__(self):
        return f"Phiếu sửa chữa #{self.id} - {self.customer.username}"


class WorkLog(BaseModel):
    technician = models.ForeignKey(User, on_delete=models.CASCADE, related_name='technician_work_logs')
    repair_ticket = models.ForeignKey(RepairTicket, on_delete=models.CASCADE, related_name='repair_ticket_work_logs')
    start_date = models.DateTimeField(auto_now_add=True)
    end_date = models.DateTimeField(default=datetime.datetime.now, null=True, blank=True)

    def __str__(self):
        return f"WorkLog #{self.id} - {self.technician.username}"


class RepairStep(BaseModel):
    work_log = models.ForeignKey(WorkLog, on_delete=models.CASCADE, related_name='repair_steps')
    step_description = models.TextField(blank=True)
    device_status = models.TextField(blank=True)

    def __str__(self):
        return self.step_description


class RepairStepUse(BaseModel):
    step = models.ForeignKey(RepairStep, on_delete=models.CASCADE, related_name='repair_step_uses')
    product = models.ForeignKey(Product, on_delete=models.CASCADE)
    price = models.DecimalField(decimal_places=2, max_digits=15)
    quantity = models.IntegerField()

    def __str__(self):
        return self.product.name + " " + str(self.quantity)