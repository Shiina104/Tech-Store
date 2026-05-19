from rest_framework import serializers

from apps.queues.models import QueueLog, QueueTicket


class QueueTicketSerializer(serializers.ModelSerializer):
    customer_username = serializers.SerializerMethodField()
    customer_display_name = serializers.SerializerMethodField()
    branch_name = serializers.CharField(source="branch.name", read_only=True)
    receptionist_username = serializers.SerializerMethodField()

    class Meta:
        model = QueueTicket
        fields = "__all__"
        read_only_fields = [
            "id", "queue_number", "call_time",
            "start_service_time", "end_service_time",
            "service_duration", "created_at", "updated_at",
        ]

    def get_customer_username(self, obj):
        return obj.customer.username if obj.customer else None

    def get_customer_display_name(self, obj):
        if obj.customer_name:
            return obj.customer_name
        if obj.customer:
            full = f"{obj.customer.first_name} {obj.customer.last_name}".strip()
            return full or obj.customer.username
        return "Khach vang lai"

    def get_receptionist_username(self, obj):
        return obj.receptionist.username if obj.receptionist else None


class QueueTicketCreateSerializer(serializers.ModelSerializer):
    """Dung khi customer/receptionist tao phieu lay so."""

    class Meta:
        model = QueueTicket
        fields = ["branch", "customer", "customer_name", "customer_phone", "notes"]
        extra_kwargs = {
            "customer": {"required": False},
            "customer_name": {"required": False},
            "customer_phone": {"required": False},
            "notes": {"required": False},
        }


class QueueLogSerializer(serializers.ModelSerializer):
    receptionist_username = serializers.CharField(source="receptionist.username", read_only=True)
    queue_number = serializers.IntegerField(source="queue_ticket.queue_number", read_only=True)

    class Meta:
        model = QueueLog
        fields = "__all__"
