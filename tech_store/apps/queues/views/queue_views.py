from rest_framework import permissions, viewsets

from apps.queues.models import QueueLog, QueueTicket
from apps.queues.serializers import QueueLogSerializer, QueueTicketSerializer
from apps.queues.services import apply_queue_log_filters, apply_queue_ticket_filters
from common.paginators import BasePaginator
from common.perms import IsReceptionistOrTechnicianOrManager


class QueueTicketViewSet(viewsets.ModelViewSet):
    queryset = QueueTicket.objects.filter(active=True).select_related("customer", "branch", "receptionist").all()
    serializer_class = QueueTicketSerializer
    pagination_class = BasePaginator

    def get_permissions(self):
        if self.action in ["list", "retrieve", "create"]:
            return [permissions.IsAuthenticated()]
        return [IsReceptionistOrTechnicianOrManager()]

    def get_queryset(self):
        queryset = super().get_queryset()
        user = self.request.user

        if user.role == "customer":
            queryset = queryset.filter(customer=user)
        elif user.role == "receptionist":
            queryset = queryset.filter(branch=user.branch)
        elif user.role == "technician":
            queryset = queryset.filter(branch=user.branch)
        elif user.role == "branch_manager":
            queryset = queryset.filter(branch=user.branch)

        return apply_queue_ticket_filters(
            queryset,
            branch_id=self.request.query_params.get("branch_id"),
            customer_id=self.request.query_params.get("customer_id"),
            receptionist_id=self.request.query_params.get("receptionist_id"),
            status=self.request.query_params.get("status"),
        ).order_by("status", "queue_number")


class QueueLogViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = QueueLog.objects.filter(active=True).select_related("queue_ticket", "receptionist").all()
    serializer_class = QueueLogSerializer
    pagination_class = BasePaginator
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        queryset = super().get_queryset()
        user = self.request.user

        if user.role == "receptionist":
            queryset = queryset.filter(queue_ticket__branch=user.branch)
        elif user.role == "technician":
            queryset = queryset.filter(queue_ticket__branch=user.branch)
        elif user.role == "branch_manager":
            queryset = queryset.filter(queue_ticket__branch=user.branch)
        elif user.role == "customer":
            queryset = queryset.filter(queue_ticket__customer=user)

        return apply_queue_log_filters(
            queryset,
            queue_ticket_id=self.request.query_params.get("queue_ticket_id"),
            receptionist_id=self.request.query_params.get("receptionist_id"),
            action=self.request.query_params.get("action"),
        ).order_by("-action_time")