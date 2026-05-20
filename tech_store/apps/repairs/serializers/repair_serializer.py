from django.utils import timezone
from rest_framework import serializers

from apps.repairs.models import RepairStep, RepairStepUse, RepairTicket, WorkLog
from apps.orders.models import Warranty


class RepairStepUseSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source="product.name", read_only=True)
    total = serializers.SerializerMethodField()

    class Meta:
        model = RepairStepUse
        fields = ["id", "step", "product", "product_name", "price", "quantity", "total", "active"]
        read_only_fields = ["id"]

    def get_total(self, obj):
        return obj.price * obj.quantity


class RepairStepSerializer(serializers.ModelSerializer):
    uses = RepairStepUseSerializer(source="repair_step_uses", many=True, read_only=True)

    class Meta:
        model = RepairStep
        fields = ["id", "work_log", "step_description", "device_status", "uses", "active", "created_at", "updated_at"]
        read_only_fields = ["id", "created_at", "updated_at"]


class WorkLogSerializer(serializers.ModelSerializer):
    technician_name = serializers.CharField(source="technician.username", read_only=True)
    steps = RepairStepSerializer(source="repair_steps", many=True, read_only=True)
    duration = serializers.SerializerMethodField()

    class Meta:
        model = WorkLog
        fields = ["id", "technician", "technician_name", "repair_ticket", "start_date", "end_date", "duration", "steps", "active"]
        read_only_fields = ["id", "start_date"]

    def get_duration(self, obj):
        if obj.end_date:
            duration = obj.end_date - obj.start_date
            return str(duration).split(".")[0]
        return None


class RepairTicketSerializer(serializers.ModelSerializer):
    customer_display_name = serializers.SerializerMethodField()
    customer_username = serializers.CharField(source="customer.username", read_only=True)
    receptionist_name = serializers.CharField(source="receptionist.username", read_only=True)
    technician_name = serializers.CharField(source="technician.username", read_only=True)
    product_name = serializers.CharField(source="product.name", read_only=True)
    branch_name = serializers.CharField(source="branch.name", read_only=True)
    work_logs = WorkLogSerializer(source="repair_ticket_work_logs", many=True, read_only=True)
    warranty_info = serializers.SerializerMethodField()

    class Meta:
        model = RepairTicket
        fields = [
            "id",
            "branch",
            "branch_name",
            "customer",
            "customer_username",
            "customer_display_name",
            "customer_name",
            "customer_phone",
            "receptionist",
            "receptionist_name",
            "technician",
            "technician_name",
            "product",
            "product_name",
            "product_description",
            "repair_status",
            "issue_description",
            "estimated_cost",
            "actual_cost",
            "payment_status",
            "work_logs",
            "warranty_info",
            "active",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]

    def get_customer_display_name(self, obj):
        if obj.customer_name:
            return obj.customer_name
        if obj.customer:
            full = f"{obj.customer.first_name} {obj.customer.last_name}".strip()
            return full or obj.customer.username
        return "Khách vãng lai"

    def get_warranty_info(self, obj):
        """Kiểm tra bảo hành còn hiệu lực cho sản phẩm (và khách hàng nếu có)."""
        if not obj.product:
            return None
        now = timezone.now()
        qs = Warranty.objects.filter(product=obj.product, active=True)
        if obj.customer:
            qs = qs.filter(order__customer=obj.customer)
        active = qs.filter(end_date__gt=now).order_by("-end_date").first()
        if active:
            return {"is_under_warranty": True, "end_date": active.end_date.isoformat()}
        # Tìm bảo hành đã hết hạn gần nhất
        expired = qs.filter(end_date__lte=now).order_by("-end_date").first()
        if expired:
            return {"is_under_warranty": False, "end_date": expired.end_date.isoformat()}
        return {"is_under_warranty": False, "end_date": None}


class RepairTicketCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = RepairTicket
        fields = [
            "id",
            "branch",
            "customer",
            "customer_name",
            "customer_phone",
            "product",
            "product_description",
            "issue_description",
            "estimated_cost",
        ]
        extra_kwargs = {
            "branch": {"required": False},
            "customer": {"required": False},
            "customer_name": {"required": False},
            "customer_phone": {"required": False},
            "product": {"required": False},
            "product_description": {"required": False},
            "issue_description": {"required": False},
            "estimated_cost": {"required": False},
        }


class RepairTicketQueueSerializer(serializers.ModelSerializer):
    customer_display_name = serializers.SerializerMethodField()
    customer_phone = serializers.SerializerMethodField()
    branch_id = serializers.IntegerField(source="branch.id", read_only=True)
    branch_name = serializers.CharField(source="branch.name", read_only=True)
    waiting_time = serializers.SerializerMethodField()

    class Meta:
        model = RepairTicket
        fields = [
            "id",
            "customer_display_name",
            "customer_phone",
            "product_description",
            "issue_description",
            "repair_status",
            "created_at",
            "branch_id",
            "branch_name",
            "waiting_time",
        ]

    def get_customer_display_name(self, obj):
        if obj.customer_name:
            return obj.customer_name
        if obj.customer:
            full = f"{obj.customer.first_name} {obj.customer.last_name}".strip()
            return full or obj.customer.username
        return "Khách vãng lai"

    def get_customer_phone(self, obj):
        if obj.customer_phone:
            return obj.customer_phone
        if obj.customer and hasattr(obj.customer, "phone"):
            return obj.customer.phone
        return None

    def get_waiting_time(self, obj):
        minutes = int((timezone.now() - obj.created_at).total_seconds() / 60)
        if minutes >= 60:
            hours = minutes // 60
            remain = minutes % 60
            return f"{hours} giờ {remain} phút"
        return f"{minutes} phút"

    class Meta:
        model = RepairTicket
        fields = [
            "id",
            "customer_display_name",
            "customer_phone",
            "product_description",
            "issue_description",
            "created_at",
            "branch_id",
            "branch_name",
            "waiting_time",
        ]

    def get_waiting_time(self, obj):
        minutes = int((timezone.now() - obj.created_at).total_seconds() / 60)
        if minutes >= 60:
            hours = minutes // 60
            remain = minutes % 60
            return f"{hours} giờ {remain} phút"
        return f"{minutes} phút"
