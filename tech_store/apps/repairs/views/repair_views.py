from django.utils import timezone
from rest_framework import permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from apps.repairs.models import RepairStep, RepairStepUse, RepairTicket, WorkLog
from apps.repairs.serializers import RepairStepSerializer, RepairTicketCreateSerializer, RepairTicketQueueSerializer, RepairTicketSerializer, WorkLogSerializer
from common.paginators import BasePaginator
from common.perms import IsReceptionist, IsReceptionistOrTechnicianOrManager, IsTechnicianOrManager


class RepairTicketViewSet(viewsets.ModelViewSet):
    queryset = RepairTicket.objects.filter(active=True).select_related("customer", "receptionist", "product").all()
    pagination_class = BasePaginator

    def get_serializer_class(self):
        if self.action == "create":
            return RepairTicketCreateSerializer
        if self.action == "current_queue":
            return RepairTicketQueueSerializer
        return RepairTicketSerializer

    def get_permissions(self):
        if self.action in ["list", "retrieve"]:
            return [permissions.IsAuthenticated()]
        if self.action == "create":
            return [IsReceptionist()]
        return [IsReceptionistOrTechnicianOrManager()]

    def get_queryset(self):
        user = self.request.user
        queryset = super().get_queryset()

        if user.role == "customer":
            queryset = queryset.filter(customer=user)
        elif user.role == "receptionist":
            queryset = queryset.filter(receptionist=user)
        elif user.role == "technician":
            queryset = queryset.filter(repair_ticket_work_logs__technician=user).distinct()
        elif user.role == "branch_manager":
            queryset = queryset.filter(receptionist__staff_profile__branch=user.branch)

        repair_status = self.request.query_params.get("repair_status")
        payment_status = self.request.query_params.get("payment_status") or self.request.query_params.get("pair_status")

        if repair_status:
            queryset = queryset.filter(repair_status=repair_status)
        if payment_status:
            queryset = queryset.filter(payment_status=payment_status)

        return queryset.order_by("-created_at")

    @action(methods=["post"], detail=True, url_path="update-repair-status")
    def update_repair_status(self, request, pk):
        ticket = self.get_object()
        new_status = request.data.get("new_status")

        if new_status not in dict(RepairTicket.REPAIR_STATUS_CHOICES):
            return Response({"error": "Trạng thái không hợp lệ"}, status=status.HTTP_400_BAD_REQUEST)

        old_status = ticket.repair_status
        ticket.repair_status = new_status
        ticket.save()

        if new_status == "repairing" and old_status != "repairing":
            WorkLog.objects.create(technician=request.user, repair_ticket=ticket)
        elif new_status == "completed" and old_status == "repairing":
            work_log = ticket.repair_ticket_work_logs.filter(end_date__isnull=True).first()
            if work_log:
                work_log.end_date = timezone.now()
                work_log.save()

        return Response({"message": "Cập nhật trạng thái thành công"})

    @action(methods=["post"], detail=True, url_path="update-paid-status")
    def update_paid_status(self, request, pk):
        ticket = self.get_object()
        new_status = request.data.get("status")

        if new_status not in dict(RepairTicket.PAYMENT_STATUS_CHOICES):
            return Response({"error": "Trạng thái không hợp lệ"}, status=status.HTTP_400_BAD_REQUEST)

        ticket.payment_status = new_status
        ticket.save()
        return Response({"message": "Cập nhật trạng thái thanh toán thành công"})

    @action(methods=["get"], detail=False, url_path=r"queue/(?P<branch_id>[^/.]+)")
    def current_queue(self, request, branch_id):
        today = timezone.now().date()
        tickets = self.get_queryset().filter(
            receptionist__staff_profile__branch_id=branch_id,
            created_at__date=today,
            repair_status="reception",
        ).order_by("created_at")

        serializer = self.get_serializer(tickets, many=True)
        return Response(serializer.data)


class WorkLogViewSet(viewsets.ModelViewSet):
    queryset = WorkLog.objects.filter(active=True).select_related("technician", "repair_ticket").all()
    serializer_class = WorkLogSerializer
    pagination_class = BasePaginator
    permission_classes = [IsTechnicianOrManager]

    def get_queryset(self):
        user = self.request.user
        queryset = super().get_queryset()

        if user.role == "technician":
            queryset = queryset.filter(technician=user)
        if user.role == "branch_manager":
            queryset = queryset.filter(technician__staff_profile__branch=user.branch)

        ticket_id = self.request.query_params.get("ticket_id")
        if ticket_id:
            queryset = queryset.filter(repair_ticket_id=ticket_id)

        return queryset

    @action(methods=["post"], detail=True, url_path="add-step")
    def add_step(self, request, pk):
        work_log = self.get_object()

        step = RepairStep.objects.create(
            work_log=work_log,
            step_description=request.data.get("step_description"),
            device_status=request.data.get("device_status", ""),
        )

        used_parts = request.data.get("used_parts", [])
        for part in used_parts:
            RepairStepUse.objects.create(
                step=step,
                product_id=part.get("product_id"),
                price=part.get("price"),
                quantity=part.get("quantity", 1),
            )

        return Response(RepairStepSerializer(step).data)

    @action(methods=["post"], detail=True, url_path="complete")
    def complete_work(self, request, pk):
        work_log = self.get_object()
        work_log.end_date = timezone.now()
        work_log.save()

        if not work_log.repair_ticket.repair_ticket_work_logs.filter(end_date__isnull=True).exists():
            work_log.repair_ticket.repair_status = "completed"
            work_log.repair_ticket.save()

        return Response({"message": "Kết thúc công việc"})
