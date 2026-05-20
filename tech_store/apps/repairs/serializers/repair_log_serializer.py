from rest_framework import serializers

from apps.repairs.models import RepairLog


class RepairLogSerializer(serializers.ModelSerializer):
    action_display = serializers.CharField(source='get_action_display', read_only=True)
    actor_name = serializers.SerializerMethodField()

    class Meta:
        model = RepairLog
        fields = ['id', 'repair_ticket', 'actor', 'actor_name', 'action', 'action_display',
                  'old_value', 'new_value', 'note', 'created_at']
        read_only_fields = fields

    def get_actor_name(self, obj):
        if obj.actor:
            return obj.actor.get_full_name() or obj.actor.username
        return None
