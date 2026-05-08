from rest_framework import serializers

from apps.queues.models import QueueLog, QueueTicket


class QueueTicketSerializer(serializers.ModelSerializer):
    class Meta:
        model = QueueTicket
        fields = "__all__"


class QueueLogSerializer(serializers.ModelSerializer):
    class Meta:
        model = QueueLog
        fields = "__all__"