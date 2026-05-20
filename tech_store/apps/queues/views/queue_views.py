from django.shortcuts import get_object_or_404
from django.utils import timezone

from rest_framework import permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from apps.notifications.services import send_notification
from apps.queues.models import QueueLog, QueueTicket
from apps.queues.serializers import QueueLogSerializer, QueueTicketSerializer, QueueTicketCreateSerializer
from apps.queues.services import apply_queue_log_filters, apply_queue_ticket_filters
from common.paginators import BasePaginator
from common.perms import IsReceptionistOrTechnicianOrManager

STAFF_ROLES = ["receptionist", "technician", "branch_manager", "admin"]


class QueueTicketViewSet(viewsets.ModelViewSet):
    queryset = QueueTicket.objects.filter(active=True).select_related("customer", "branch", "receptionist").all()
    pagination_class = BasePaginator

    def get_serializer_class(self):
        if self.action == "create":
            return QueueTicketCreateSerializer
        return QueueTicketSerializer

    def get_permissions(self):
        # customer can also cancel their own ticket
        if self.action in ["list", "retrieve", "create", "cancel"]:
            return [permissions.IsAuthenticated()]
        return [IsReceptionistOrTechnicianOrManager()]

    def perform_create(self, serializer):
        user = self.request.user

        # Explicit customer field from payload (staff creating on behalf)
        customer = serializer.validated_data.get("customer")

        # Auto-assign when the caller is a customer
        if not customer and user.role == "customer":
            customer = user

        # Auto-populate display name
        customer_name = serializer.validated_data.get("customer_name")
        if not customer_name and customer:
            full = f"{customer.first_name} {customer.last_name}".strip()
            customer_name = full or customer.username

        # Auto-populate phone
        customer_phone = serializer.validated_data.get("customer_phone")
        if not customer_phone and customer and getattr(customer, "phone", None):
            customer_phone = customer.phone

        serializer.save(
            customer=customer,
            customer_name=customer_name,
            customer_phone=customer_phone,
        )

    def get_queryset(self):
        queryset = super().get_queryset()
        user = self.request.user
        mode = self.request.query_params.get("mode")

        if user.role == "customer" or mode == "mine":
            queryset = queryset.filter(customer=user).order_by("-created_at")
        elif user.role in STAFF_ROLES and user.role != "admin":
            if user.branch:
                queryset = queryset.filter(branch=user.staff_profile.branch)
            if mode == "available":
                queryset = queryset.filter(status="waiting")
            elif mode == "takeon":
                queryset = queryset.filter(receptionist=user).order_by("-created_at")
        elif user.role == "admin":
            queryset = queryset.order_by("-created_at")

        queryset = apply_queue_ticket_filters(
            queryset,
            branch_id=self.request.query_params.get("branch_id"),
            customer_id=self.request.query_params.get("customer_id"),
            receptionist_id=self.request.query_params.get("receptionist_id"),
            status=self.request.query_params.get("status"),
            search=self.request.query_params.get("search"),
        )

        return queryset

    # ------------------------------------------------------------------ helpers
    def _notify_customer(self, ticket, title, message):
        if ticket.customer:
            send_notification(
                user=ticket.customer,
                title=title,
                message=message,
                notification_type="queue",
                metadata={"queue_ticket_id": ticket.id, "queue_number": ticket.queue_number},
            )

    def _assign_and_call(self, ticket, user):
        """Set ticket to calling, assign receptionist, log the action."""
        ticket.status = "calling"
        ticket.receptionist = user
        ticket.save()  # model.save() auto-sets call_time
        QueueLog.objects.create(receptionist=user, queue_ticket=ticket, action="call")
        self._notify_customer(
            ticket,
            "Đến lượt của bạn!",
            f"Số thứ tự #{ticket.queue_number} tại chi nhánh {ticket.branch.name} đang được gọi. Vui lòng đến quầy.",
        )

    # ----------------------------------------------------------- custom actions

    @action(methods=["post"], detail=False, url_path="call-next")
    def call_next(self, request):
        """
        Receptionist goi so ke tiep dang cho trong chi nhanh (theo thu tu queue_number).
        POST /api/queue-tickets/call-next/
        """
        user = request.user
        branch = getattr(user, "branch", None)
        if not branch:
            return Response(
                {"error": "Nhan vien chua duoc gan chi nhanh"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        ticket = (
            QueueTicket.objects.filter(branch=branch, status="waiting", active=True)
            .order_by("queue_number")
            .first()
        )
        if not ticket:
            return Response({"error": "Khong con so nao dang cho"}, status=status.HTTP_404_NOT_FOUND)

        self._assign_and_call(ticket, user)
        return Response(QueueTicketSerializer(ticket).data)

    @action(methods=["post"], detail=True, url_path="call")
    def call(self, request, pk=None):
        """
        Receptionist nhan va goi mot phieu cu the tu danh sach cho.
        POST /api/queue-tickets/{id}/call/
        """
        ticket = get_object_or_404(QueueTicket, pk=pk, active=True)

        if ticket.status != "waiting":
            return Response(
                {"error": f"Phieu dang o trang thai '{ticket.get_status_display()}', khong the goi"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        self._assign_and_call(ticket, request.user)
        return Response(QueueTicketSerializer(ticket).data)

    @action(methods=["post"], detail=True, url_path="serve")
    def serve(self, request, pk=None):
        """
        Bat dau phuc vu - chuyen tu calling sang serving.
        POST /api/queue-tickets/{id}/serve/
        """
        ticket = get_object_or_404(QueueTicket, pk=pk, active=True)

        if ticket.status != "calling":
            return Response(
                {"error": f"Phieu dang o trang thai '{ticket.get_status_display()}', khong the bat dau phuc vu"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        ticket.status = "serving"
        ticket.save()
        QueueLog.objects.create(receptionist=request.user, queue_ticket=ticket, action="start")
        return Response(QueueTicketSerializer(ticket).data)

    @action(methods=["post"], detail=True, url_path="complete")
    def complete(self, request, pk=None):
        """
        Hoan thanh phieu - ket thuc phuc vu.
        POST /api/queue-tickets/{id}/complete/
        """
        ticket = get_object_or_404(QueueTicket, pk=pk, active=True)

        if ticket.status not in ["calling", "serving"]:
            return Response(
                {"error": f"Phieu dang o trang thai '{ticket.get_status_display()}', khong the hoan thanh"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        ticket.status = "completed"
        ticket.save()  # model.save() auto-sets end_service_time + service_duration
        QueueLog.objects.create(receptionist=request.user, queue_ticket=ticket, action="complete")
        return Response(QueueTicketSerializer(ticket).data)

    @action(methods=["post"], detail=True, url_path="cancel")
    def cancel(self, request, pk=None):
        """
        Huy phieu: customer huy phieu cua minh (chi khi dang cho),
        hoac staff huy phieu o trang thai waiting / calling.
        POST /api/queue-tickets/{id}/cancel/
        """
        user = request.user
        ticket = get_object_or_404(QueueTicket, pk=pk, active=True)

        if user.role == "customer":
            if ticket.customer_id != user.id:
                return Response({"error": "Khong co quyen huy phieu nay"}, status=status.HTTP_403_FORBIDDEN)
            if ticket.status != "waiting":
                return Response(
                    {"error": "Chi co the huy phieu khi dang o trang thai cho"},
                    status=status.HTTP_400_BAD_REQUEST,
                )
        elif ticket.status not in ["waiting", "calling"]:
            return Response(
                {"error": f"Phieu dang o trang thai '{ticket.get_status_display()}', khong the huy"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        ticket.status = "cancelled"
        ticket.save()

        if user.role in STAFF_ROLES:
            QueueLog.objects.create(receptionist=user, queue_ticket=ticket, action="cancel")

        return Response(QueueTicketSerializer(ticket).data)


class QueueLogViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = QueueLog.objects.filter(active=True).select_related("queue_ticket", "receptionist").all()
    serializer_class = QueueLogSerializer
    pagination_class = BasePaginator
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        queryset = super().get_queryset()
        user = self.request.user

        if user.role in STAFF_ROLES and user.role != "admin":
            if user.branch:
                queryset = queryset.filter(queue_ticket__branch=user.branch)
        elif user.role == "customer":
            queryset = queryset.filter(queue_ticket__customer=user)

        return apply_queue_log_filters(
            queryset,
            queue_ticket_id=self.request.query_params.get("queue_ticket_id"),
            receptionist_id=self.request.query_params.get("receptionist_id"),
            action=self.request.query_params.get("action"),
        ).order_by("-action_time")
