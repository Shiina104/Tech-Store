from django.utils import timezone
from rest_framework import serializers

from apps.repairs.models import RepairStep, RepairStepUse, RepairTicket, WorkLog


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
    customer_name = serializers.CharField(source="customer.username", read_only=True)
    receptionist_name = serializers.CharField(source="receptionist.username", read_only=True)
    product_name = serializers.CharField(source="product.name", read_only=True)
    work_logs = WorkLogSerializer(source="repair_ticket_work_logs", many=True, read_only=True)

    class Meta:
        model = RepairTicket
        fields = [
            "id",
            "customer",
            "customer_name",
            "receptionist",
            "receptionist_name",
            "product",
            "product_name",
            "product_description",
            "repair_status",
            "issue_decrpition",
            "estimated_cost",
            "actual_cost",
            "payment_status",
            "work_logs",
            "active",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]


class RepairTicketCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = RepairTicket
        fields = ["customer", "receptionist", "product", "product_description", "issue_decrpition"]

    def create(self, validated_data):
        return RepairTicket.objects.create(**validated_data)


class RepairTicketQueueSerializer(serializers.ModelSerializer):
    customer_name = serializers.CharField(source="customer.username", read_only=True)
    customer_phone = serializers.CharField(source="customer.phone", read_only=True)
    branch_id = serializers.IntegerField(source="receptionist.branch.id", read_only=True)
    branch_name = serializers.CharField(source="receptionist.branch.name", read_only=True)
    waiting_time = serializers.SerializerMethodField()

    class Meta:
        model = RepairTicket
        fields = [
            "id",
            "customer_name",
            "customer_phone",
            "product_description",
            "issue_decrpition",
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
