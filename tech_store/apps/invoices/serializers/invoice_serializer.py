from rest_framework import serializers

from apps.invoices.models import Invoice


class InvoiceSerializer(serializers.ModelSerializer):
    staff_name = serializers.SerializerMethodField()
    order_id = serializers.IntegerField(source='order.id', read_only=True, default=None)
    repair_ticket_id = serializers.IntegerField(source='repair_ticket.id', read_only=True, default=None)

    class Meta:
        model = Invoice
        fields = [
            'id',
            'invoice_type',
            'order_id',
            'repair_ticket_id',
            'customer',
            'customer_name',
            'customer_phone',
            'staff',
            'staff_name',
            'total_amount',
            'amount_paid',
            'change_amount',
            'cost_amount',
            'profit',
            'note',
            'created_at',
        ]

    def get_staff_name(self, obj):
        if not obj.staff:
            return None
        full = f"{obj.staff.first_name} {obj.staff.last_name}".strip()
        return full or obj.staff.username
