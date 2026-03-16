from datetime import datetime, timedelta

from rest_framework import serializers
from django.contrib.auth import authenticate
from .models import (
    User, Branch, ProductCategory, Product, ProductImage, ProductStock, ProductDetail,
    Order, OrderItem, Warranty, RepairTicket, WorkLog, RepairStep, RepairStepUse
)


# ============= USER SERIALIZERS =============
class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ('id', 'username', 'first_name', 'last_name', 'role', 'email', 'phone', 'avatar', 'branch')
        read_only_fields = ['id']

class UserRegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True)
    confirm_password = serializers.CharField(write_only=True)

    class Meta:
        model = User
        fields = ('username', 'password', 'confirm_password', 'first_name', 'last_name', 'email', 'phone', 'role', ' branch')

    def validate(self, data):
        if data['password'] != data['confirm_password']:
            raise serializers.ValidationError("Passwords don't match")
        return data

    def create(self, validated_data):
        validated_data.pop('confirm_password')
        password = validated_data.pop('password')
        user = User.objects.create_user(**validated_data)
        user.set_password(password)
        user.save()
        return user

class UserLoginSerializer(serializers.Serializer):
    username = serializers.CharField()
    password = serializers.CharField()

    def validate(self, data):
        username = data.get('username')
        password = data.get('password')

        if username and password:
            user = authenticate(username=username, password=password)
            if user:
                if not user.is_active:
                    raise serializers.ValidationError("User is inactive")
                data['user'] = user
            else:
                raise serializers.ValidationError("Username or password is incorrect")
        else:
            raise serializers.ValidationError("Please provide both username and password")
        return data

# ============= BRANCH SERIALIZERS =============
class BranchSerializer(serializers.ModelSerializer):
    class Meta:
        model = Branch
        fields = ['id', 'name', 'address', 'phone', 'email',
                  'opening_hours', 'active', 'created_at', 'updated_at']
        read_only_fields = ['id', 'created_at', 'updated_at']

# ============= PRODUCT SERIALIZERS =============
class ProductCategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = ProductCategory
        fields = ['id', 'name', 'description', 'active']
        read_only_fields = ['id']

class ProductImageSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProductImage
        fields = ['id', 'product', 'image', 'active']
        read_only_fields = ['id']

class ProductDetailSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProductDetail
        fields = ['id', 'product', 'name', 'description', 'active']
        read_only_fields = ['id']

class ProductStockSerializer(serializers.ModelSerializer):
    branch_name = serializers.CharField(source='branch.name', read_only=True)
    product_name = serializers.CharField(source='product.name', read_only=True)

    class Meta:
        model = ProductStock
        fields = ['id', 'product', 'product_name', 'branch', 'branch_name', 'quantity', 'active']
        read_only_fields = ['id']

class ProductSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source='category.name', read_only=True)
    images = ProductImageSerializer(many=True, read_only=True)
    details = ProductDetailSerializer(many=True, read_only=True)
    stock_info = ProductStockSerializer(many=True, read_only=True)

    class Meta:
        model = Product
        fields = ['id', 'name', 'category', 'category_name', 'warranty_period', 'description', 'price',
                  'selling_price', 'active', 'images', 'details', 'stock_info', 'created_at', 'updated_at']
        read_only_fields = ['id', 'created_at', 'updated_at']

    def get_stock_info(self, obj):
        stocks = ProductStock.objects.filter(product=obj, active=True)
        return ProductStockSerializer(stocks, many=True).data

# ============= ORDER SERIALIZERS =============
class OrderItemSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source='product.name', read_only=True)
    subtotal = serializers.SerializerMethodField()

    class Meta:
        model = OrderItem
        fields = ['id', 'product', 'product_name', 'quantity', 'price', 'subtotal', 'active']
        read_only_fields = ['id']

    def get_subtotal(self, obj):
        return obj.quantity * obj.price

class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)
    customer_name = serializers.CharField(source='customer.username', read_only=True)
    saler_name = serializers.CharField(source='sale.username', read_only=True)
    total_items = serializers.SerializerMethodField()

    class Meta:
        model = Order
        fields = ['id', 'customer', 'customer_name', 'saler', 'saler_name', 'total_amount',
                  'status', 'items', 'total_items', 'active', 'created_at', 'updated_at']
        read_only_fields = ['id', 'created_at', 'updated_at']

    def get_total_items(self, obj):
        return obj.items.count()


class OrderCreateSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True)

    class Meta:
        model = Order
        fields = ['customer', 'saler', 'items', 'status']

    def create(self, validated_data):
        items_data = validated_data.pop('items')
        order = Order.objects.create(**validated_data)

        total_amount = 0
        for item_data in items_data:
            item = OrderItem.objects.create(order=order, **item_data)
            total_amount += item.quantity * item.price

            # Update product stock
            stock = ProductStock.objects.get(
                product=item.product,
                branch=order.saler.branch
            )
            stock.quantity -= item.quantity
            stock.save()

        order.total_amount = total_amount
        order.save()

        # Create warranty for product
        for item in order.items.all():
            Warranty.objects.create(
                order=order,
                product=item.product,
                end_date=datetime.now() + timedelta(days=item.product.warranty_period * 30)
            )

        return order

# ============= WARRANTY SERIALIZERS =============
class WarrantySerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source='product.name', read_only=True)
    days_remaining = serializers.SerializerMethodField()
    class Meta:
        model = Warranty
        fields = ['id', 'order', 'product', 'product_name', 'start_date', 'end_date', 'days_remaining', 'active']
        read_only_fields = ['id', 'start_date']

    def get_days_remaining(self, obj):
        if obj.end_date > datetime.now():
            return (obj.end_date - datetime.now()).days
        return 0

# ============= REPAIR TICKET SERIALIZERS =============
class RepairStepUseSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source='product.name', read_only=True)
    total = serializers.SerializerMethodField()

    class Meta:
        model = RepairStepUse
        fields = ['id', 'step', 'product', 'product_name', 'price', 'quantity', 'total', 'active']
        read_only_fields = ['id']

    def get_total(self, obj):
        return obj.price * obj.quantity

class RepairStepSerializer(serializers.ModelSerializer):
    uses = RepairStepUseSerializer(many=True, read_only=True)

    class Meta:
        model = RepairStep
        fields = ['id', 'work_log', 'step_description', 'device_status', 'uses', 'active', 'created_at', 'updated_at']
        read_only_fields = ['id', 'created_at', 'updated_at']

class WorkLogSerializer(serializers.ModelSerializer):
    technician_name = serializers.CharField(source='technician.username', read_only=True)
    steps = RepairStepSerializer(many=True, read_only=True)
    duration = serializers.SerializerMethodField()

    class Meta:
        model = WorkLog
        fields = ['id', 'technician', 'technician_name', 'repair_ticket', 'start_date', 'end_date', 'duration', 'steps', 'active']
        read_only_fields = ['id', 'start_date']

    def get_duration(self, obj):
        if obj.end_date:
            duration = obj.end_date - obj.start_date
            return str(duration).split('.')[0] #HH:MM:SS
        return None

class RepairTicketSerializer(serializers.ModelSerializer):
    customer_name = serializers.CharField(source='customer.username', read_only=True)
    receptionist_name = serializers.CharField(source='receptionist.username', read_only=True)
    product_name = serializers.CharField(source='product.name', read_only=True)
    work_log = WorkLogSerializer(read_only=True)

    class Meta:
        model = RepairTicket
        fields = ['id', 'customer', 'customer_name', 'receptionist', 'receptionist_name',
                 'product', 'product_name', 'product_decription', 'repair_status',
                 'issue_decrpition', 'estimated_cost', 'actual_cost', 'paid_status',
                 'work_log', 'active', 'created_at', 'updated_at']
        read_only_fields = ['id', 'created_at', 'updated_at']

class RepairTicketCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = RepairTicket
        fields = ['customer', 'receptionist', 'product', 'product_decription', 'issue_decrpition']

    def create(self, validated_data):
        # Auto-set queue number based on branch
        branch = validated_data['receptionist'].branch
        last_ticket = RepairTicket.objects.filter(
            receptionist__branch=branch,
            created_at__date=datetime.now().date()
        ).order_by('-created_at').first()

        if last_ticket:
            queue_number = last_ticket.id + 1
        else:
            queue_number = 1

        ticket = RepairTicket.objects.create(**validated_data)
        return ticket


class RepairTicketQueueSerializer(serializers.ModelSerializer):
    customer_name = serializers.CharField(source='customer.username', read_only=True)
    customer_phone = serializers.CharField(source='customer.phone', read_only=True)
    branch_id = serializers.IntegerField(source='receptionist.branch.id', read_only=True)
    branch_name = serializers.CharField(source='receptionist.branch.name', read_only=True)
    queue_position = serializers.SerializerMethodField()
    waiting_time = serializers.SerializerMethodField()

    class Meta:
        model = RepairTicket
        fields = ['id', 'queue_number', 'customer_name', 'customer_phone',
                  'product_decription', 'issue_decrpition', 'created_at',
                  'branch_id', 'branch_name', 'queue_position', 'waiting_time']

    def get_queue_position(self, obj):
        # Lấy branch từ receptionist
        branch = obj.receptionist.branch

        earlier_tickets = RepairTicket.objects.filter(
            receptionist__branch=branch,
            created_at__date=obj.created_at.date(),
            repair_status='reception',
            queue_number__lt=obj.queue_number
        ).count()

        return earlier_tickets + 1

    def get_waiting_time(self, obj):
        position = self.get_queue_position(obj)

        if position <= 1:
            return 0

        estimated_time_per_ticket = 30  # phút
        waiting_minutes = (position - 1) * estimated_time_per_ticket

        if waiting_minutes >= 60:
            hours = waiting_minutes // 60
            minutes = waiting_minutes % 60
            return f"{hours} giờ {minutes} phút"
        else:
            return f"{waiting_minutes} phút"