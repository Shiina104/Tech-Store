from django.db.models import Q
from django.utils import timezone
from rest_framework import permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from django.shortcuts import get_object_or_404
from apps.notifications.services import send_notification
from apps.invoices.services import create_repair_invoice
from apps.repairs.models import RepairStep, RepairStepUse, RepairTicket, RepairLog, WorkLog
from apps.orders.models import Warranty
from apps.repairs.serializers import (
    RepairLogSerializer,
    RepairStepSerializer,
    RepairTicketCreateSerializer,
    RepairTicketQueueSerializer,
    RepairTicketSerializer,
    WorkLogSerializer,
)
from common.paginators import BasePaginator
from common.perms import IsAdminOrBranchManager, IsReceptionist, IsReceptionistOrTechnicianOrManager, IsTechnicianOrManager


class RepairTicketViewSet(viewsets.ModelViewSet):
    queryset = (
        RepairTicket.objects.filter(active=True)
        .select_related("branch", "customer", "receptionist", "technician", "product")
        .all()
    )
    pagination_class = BasePaginator

    def get_serializer_class(self):
        if self.action == "create":
            return RepairTicketCreateSerializer
        if self.action == "current_queue":
            return RepairTicketQueueSerializer
        return RepairTicketSerializer

    def get_permissions(self):
        if self.action in ["list", "retrieve", "customer_purchases"]:
            return [permissions.IsAuthenticated()]
        if self.action == "create":
            return [IsReceptionist()]
        return [IsReceptionistOrTechnicianOrManager()]

    def get_queryset(self):
        user = self.request.user
        queryset = super().get_queryset()
        mode = self.request.query_params.get("mode")

        if user.role == "customer" or mode == "mine":
            queryset = queryset.filter(customer=user)
        elif user.role == "receptionist":
            if user.branch:
                queryset = queryset.filter(branch=user.branch).order_by("-created_at")
        elif user.role == "technician":
            if mode == "available":
                queryset = queryset.filter(technician__isnull=True, repair_status="reception").order_by("created_at")
                if user.branch:
                    queryset = queryset.filter(branch=user.branch).order_by("created_at")
            else:
                # mode=takeon or default: repairs assigned to this technician
                queryset = queryset.filter(technician=user).order_by("-created_at")
        elif user.role == "branch_manager":
            if user.branch:
                queryset = queryset.filter(branch=user.branch).order_by("-created_at")
        elif user.role == "admin":
            queryset = queryset.order_by("-created_at")

        repair_status = self.request.query_params.get("repair_status")
        payment_status = self.request.query_params.get("payment_status") or self.request.query_params.get("pair_status")

        if repair_status:
            queryset = queryset.filter(repair_status=repair_status)
        if payment_status:
            queryset = queryset.filter(payment_status=payment_status)

        search = self.request.query_params.get("search")
        if search:
            queryset = queryset.filter(
                Q(customer_name__icontains=search) |
                Q(customer_phone__icontains=search) |
                Q(customer__first_name__icontains=search) |
                Q(customer__last_name__icontains=search)
            )

        return queryset

    def perform_create(self, serializer):
        user = self.request.user
        customer = serializer.validated_data.get("customer")

        customer_name = serializer.validated_data.get("customer_name")
        if not customer_name and customer:
            full = f"{customer.first_name} {customer.last_name}".strip()
            customer_name = full or customer.username

        customer_phone = serializer.validated_data.get("customer_phone")
        if not customer_phone and customer and hasattr(customer, "phone"):
            customer_phone = customer.phone

        branch = serializer.validated_data.get("branch") or getattr(user, "branch", None)

        serializer.save(
            receptionist=user,
            branch=branch,
            customer_name=customer_name,
            customer_phone=customer_phone,
        )
        RepairLog.objects.create(
            repair_ticket=serializer.instance, actor=user, action="created",
            new_value="reception",
        )

    @action(methods=["post"], detail=True, url_path="accept")
    def accept(self, request, pk=None):
        """Technician accepts an unassigned repair ticket."""
        ticket = get_object_or_404(RepairTicket, pk=pk, active=True)

        if ticket.technician_id:
            return Response(
                {"error": "Phi\u1ebfu n\u00e0y \u0111\u00e3 \u0111\u01b0\u1ee3c k\u1ef9 thu\u1eadt vi\u00ean kh\u00e1c nh\u1eadn"},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if ticket.repair_status != "reception":
            return Response(
                {"error": f"Phi\u1ebfu \u0111ang \u1edf tr\u1ea1ng th\u00e1i '{ticket.get_repair_status_display()}', kh\u00f4ng th\u1ec3 nh\u1eadn"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        ticket.technician = request.user
        ticket.repair_status = "repairing"
        ticket.save()

        RepairLog.objects.create(
            repair_ticket=ticket, actor=request.user, action="accepted",
            old_value="reception", new_value="repairing",
        )

        WorkLog.objects.create(technician=request.user, repair_ticket=ticket)

        if ticket.customer:
            send_notification(
                user=ticket.customer,
                title="K\u1ef9 thu\u1eadt vi\u00ean \u0111\u00e3 nh\u1eadn phi\u1ebfu s\u1eeda ch\u1eefa",
                message=f"Phi\u1ebfu s\u1eeda ch\u1eefa #{ticket.id} c\u1ee7a b\u1ea1n \u0111\u00e3 \u0111\u01b0\u1ee3c k\u1ef9 thu\u1eadt vi\u00ean {request.user.username} ti\u1ebfp nh\u1eadn.",
                notification_type="repair",
                metadata={"repair_ticket_id": ticket.id},
            )

        if ticket.receptionist:
            send_notification(
                user=ticket.receptionist,
                title="K\u1ef9 thu\u1eadt vi\u00ean \u0111\u00e3 nh\u1eadn phi\u1ebfu",
                message=f"K\u1ef9 thu\u1eadt vi\u00ean {request.user.username} \u0111\u00e3 nh\u1eadn phi\u1ebfu s\u1eeda ch\u1eefa #{ticket.id}.",
                notification_type="repair",
                metadata={"repair_ticket_id": ticket.id},
            )

        return Response(RepairTicketSerializer(ticket, context={"request": request}).data)

    @action(methods=["post"], detail=True, url_path="repaired")
    def mark_repaired(self, request, pk=None):
        """Technician marks repair as done, waiting for customer pickup."""
        ticket = self.get_object()

        if ticket.repair_status != "repairing":
            return Response(
                {"error": f"Phi\u1ebfu \u0111ang \u1edf tr\u1ea1ng th\u00e1i '{ticket.get_repair_status_display()}', kh\u00f4ng th\u1ec3 \u0111\u00e1nh d\u1ea5u s\u1eeda xong"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if ticket.actual_cost is None:
            return Response(
                {"error": "Vui l\u00f2ng nh\u1eadp chi ph\u00ed th\u1ef1c t\u1ebf tr\u01b0\u1edbc khi \u0111\u00e1nh d\u1ea5u s\u1eeda xong"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        open_logs = ticket.repair_ticket_work_logs.filter(end_date__isnull=True)
        for wl in open_logs:
            wl.end_date = timezone.now()
            wl.save()

        ticket.repair_status = "repaired"
        ticket.save()
        RepairLog.objects.create(
            repair_ticket=ticket, actor=request.user, action="status_change",
            old_value="repairing", new_value="repaired",
        )
        cost_display = f"{int(float(ticket.actual_cost)):,}\u0111"

        if ticket.receptionist:
            send_notification(
                user=ticket.receptionist,
                title="Phi\u1ebfu s\u1eeda ch\u1eefa \u0111\u00e3 s\u1eeda xong \u2014 c\u1ea7n b\u00e0n giao",
                message=f"K\u1ef9 thu\u1eadt vi\u00ean {request.user.username} \u0111\u00e3 ho\u00e0n t\u1ea5t phi\u1ebfu #{ticket.id}. Chi ph\u00ed: {cost_display}. Vui l\u00f2ng b\u00e0n giao thi\u1ebft b\u1ecb cho kh\u00e1ch.",
                notification_type="repair",
                metadata={"repair_ticket_id": ticket.id, "repair_status": "repaired"},
            )

        if ticket.customer:
            send_notification(
                user=ticket.customer,
                title="Thi\u1ebft b\u1ecb c\u1ee7a b\u1ea1n \u0111\u00e3 s\u1eeda xong",
                message=f"Phi\u1ebfu s\u1eeda ch\u1eefa #{ticket.id} \u0111\u00e3 ho\u00e0n t\u1ea5t. Chi ph\u00ed: {cost_display}. Vui l\u00f2ng \u0111\u1ebfn c\u1eeda h\u00e0ng nh\u1eadn thi\u1ebft b\u1ecb.",
                notification_type="repair",
                metadata={"repair_ticket_id": ticket.id, "repair_status": "repaired", "actual_cost": str(ticket.actual_cost)},
            )

        return Response(RepairTicketSerializer(ticket, context={"request": request}).data)

    @action(methods=["post"], detail=True, url_path="complete")
    def complete_ticket(self, request, pk=None):
        """Mark a repair ticket as completed and close all open work logs."""
        ticket = self.get_object()

        if ticket.repair_status == "completed":
            return Response(
                {"error": "Phi\u1ebfu \u0111\u00e3 ho\u00e0n th\u00e0nh"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if ticket.repair_status not in ("repairing", "repaired"):
            return Response(
                {"error": f"Phi\u1ebfu \u0111ang \u1edf tr\u1ea1ng th\u00e1i '{ticket.get_repair_status_display()}', kh\u00f4ng th\u1ec3 ho\u00e0n th\u00e0nh"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        open_logs = ticket.repair_ticket_work_logs.filter(end_date__isnull=True)
        for wl in open_logs:
            wl.end_date = timezone.now()
            wl.save()

        old_status = ticket.repair_status
        ticket.repair_status = "completed"
        ticket.save()

        RepairLog.objects.create(
            repair_ticket=ticket, actor=request.user, action="status_change",
            old_value=old_status, new_value="completed",
        )

        if ticket.customer:
            send_notification(
                user=ticket.customer,
                title="Phiếu sửa chữa hoàn thành",
                message=f"Phiếu sửa chữa #{ticket.id} của bạn đã được hoàn thành.",
                notification_type="repair",
                metadata={"repair_ticket_id": ticket.id, "repair_status": "completed"},
            )

        return Response(RepairTicketSerializer(ticket, context={"request": request}).data)

    @action(methods=["get"], detail=False, url_path="customer-purchases")
    def customer_purchases(self, request):
        """Return a customer's purchased products with warranty info for receptionist to select."""
        customer_id = request.query_params.get("customer_id")
        if not customer_id:
            return Response({"error": "customer_id l\u00e0 b\u1eaft bu\u1ed9c"}, status=status.HTTP_400_BAD_REQUEST)

        from apps.orders.models import Warranty

        warranties = (
            Warranty.objects.filter(order__customer_id=customer_id, active=True)
            .select_related("product", "order")
            .order_by("-end_date")
        )

        now = timezone.now()
        data = [
            {
                "product_id": w.product.id,
                "product_name": w.product.name,
                "order_id": w.order.id,
                "warranty_end_date": w.end_date,
                "warranty_active": w.end_date >= now if w.end_date else False,
            }
            for w in warranties
        ]
        return Response(data)

    @action(methods=["post"], detail=True, url_path="update-repair-status")
    def update_repair_status(self, request, pk=None):
        ticket = self.get_object()
        new_status = request.data.get("new_status")

        if new_status not in dict(RepairTicket.REPAIR_STATUS_CHOICES):
            return Response({"error": "Tr\u1ea1ng th\u00e1i kh\u00f4ng h\u1ee3p l\u1ec7"}, status=status.HTTP_400_BAD_REQUEST)

        old_status = ticket.repair_status
        ticket.repair_status = new_status
        ticket.save()

        RepairLog.objects.create(
            repair_ticket=ticket, actor=request.user, action="status_change",
            old_value=old_status, new_value=new_status,
        )

        if new_status == "repairing" and old_status != "repairing":
            WorkLog.objects.create(technician=request.user, repair_ticket=ticket)
        elif new_status == "completed" and old_status == "repairing":
            work_log = ticket.repair_ticket_work_logs.filter(end_date__isnull=True).first()
            if work_log:
                work_log.end_date = timezone.now()
                work_log.save()

        status_label = dict(RepairTicket.REPAIR_STATUS_CHOICES).get(new_status, new_status)
        if ticket.customer:
            send_notification(
                user=ticket.customer,
                title="C\u1eadp nh\u1eadt tr\u1ea1ng th\u00e1i s\u1eeda ch\u1eefa",
                message=f"Phi\u1ebfu s\u1eeda ch\u1eefa #{ticket.id} c\u1ee7a b\u1ea1n hi\u1ec7n \u0111ang \u1edf tr\u1ea1ng th\u00e1i: {status_label}.",
                notification_type="repair",
                metadata={"repair_ticket_id": ticket.id, "repair_status": new_status},
            )

        return Response({"message": "C\u1eadp nh\u1eadt tr\u1ea1ng th\u00e1i th\u00e0nh c\u00f4ng"})

    @action(methods=["post"], detail=True, url_path="update-payment-status")
    def update_payment_status(self, request, pk=None):
        ticket = self.get_object()
        new_status = request.data.get("status")

        if new_status not in dict(RepairTicket.PAYMENT_STATUS_CHOICES):
            return Response({"error": "Tr\u1ea1ng th\u00e1i kh\u00f4ng h\u1ee3p l\u1ec7"}, status=status.HTTP_400_BAD_REQUEST)

        prev_payment_status = ticket.payment_status
        ticket.payment_status = new_status
        ticket.save()

        if prev_payment_status != "paid" and new_status == "paid":
            RepairLog.objects.create(
                repair_ticket=ticket, actor=request.user, action="payment_confirmed",
                old_value=prev_payment_status, new_value="paid",
            )
            amount_paid = request.data.get("amount_paid")
            create_repair_invoice(ticket, staff=request.user, amount_paid=amount_paid)
            # Auto-complete when payment made for a repaired ticket
            if ticket.repair_status == "repaired":
                ticket.repair_status = "completed"
                ticket.save(update_fields=["repair_status"])
                if ticket.customer:
                    send_notification(
                        user=ticket.customer,
                        title="Phi\u1ebfu s\u1eeda ch\u1eefa \u0111\u00e3 ho\u00e0n th\u00e0nh",
                        message=f"Phi\u1ebfu s\u1eeda ch\u1eefa #{ticket.id} \u0111\u00e3 \u0111\u01b0\u1ee3c thanh to\u00e1n v\u00e0 ho\u00e0n th\u00e0nh. C\u1ea3m \u01a1n b\u1ea1n \u0111\u00e3 s\u1eed d\u1ee5ng d\u1ecbch v\u1ee5!",
                        notification_type="repair",
                        metadata={"repair_ticket_id": ticket.id, "repair_status": "completed"},
                    )
            # Auto-create warranties for products installed during repair
            if ticket.customer:
                used_product_ids = (
                    RepairStepUse.objects
                    .filter(step__work_log__repair_ticket=ticket, active=True)
                    .values_list("product_id", flat=True)
                    .distinct()
                )
                for product_id in used_product_ids:
                    Warranty.objects.get_or_create(
                        repair_ticket=ticket,
                        product_id=product_id,
                        defaults={"order": None},
                    )
        return Response({"message": "C\u1eadp nh\u1eadt tr\u1ea1ng th\u00e1i thanh to\u00e1n th\u00e0nh c\u00f4ng"})

    @action(methods=["get"], detail=False, url_path=r"queue/(?P<branch_id>[^/.]+)")
    def current_queue(self, request, branch_id):
        today = timezone.now().date()
        tickets = (
            RepairTicket.objects.filter(active=True)
            .filter(branch_id=branch_id, created_at__date=today, repair_status="reception")
            .order_by("created_at")
        )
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
    def add_step(self, request, pk=None):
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

            # Auto-create warranties for products used in this step
            if work_log.repair_ticket.customer:
                from apps.orders.models import Warranty

                Warranty.objects.get_or_create(
                    repair_ticket=work_log.repair_ticket,
                    product_id=part.get("product_id"),
                    defaults={"order": None},
                )

        return Response(RepairStepSerializer(step).data)

    @action(methods=["post"], detail=True, url_path="complete")
    def complete_work(self, request, pk=None):
        work_log = self.get_object()
        work_log.end_date = timezone.now()
        work_log.save()

        repair_ticket = work_log.repair_ticket
        if not repair_ticket.repair_ticket_work_logs.filter(end_date__isnull=True).exists():
            repair_ticket.repair_status = "completed"
            repair_ticket.save()
            if repair_ticket.customer:
                send_notification(
                    user=repair_ticket.customer,
                    title="Phi\u1ebfu s\u1eeda ch\u1eefa ho\u00e0n th\u00e0nh",
                    message=f"Phi\u1ebfu s\u1eeda ch\u1eefa #{repair_ticket.id} c\u1ee7a b\u1ea1n \u0111\u00e3 \u0111\u01b0\u1ee3c ho\u00e0n th\u00e0nh.",
                    notification_type="repair",
                    metadata={"repair_ticket_id": repair_ticket.id, "repair_status": "completed"},
                )

        return Response(WorkLogSerializer(work_log).data)


class RepairLogViewSet(viewsets.ReadOnlyModelViewSet):
    """Lịch sử thao tác phiếu sửa chữa — chỉ branch_manager và admin."""
    serializer_class = RepairLogSerializer
    pagination_class = BasePaginator
    permission_classes = [IsAdminOrBranchManager]

    def get_queryset(self):
        user = self.request.user
        qs = RepairLog.objects.select_related("repair_ticket", "actor").all()
        if user.role == "branch_manager" and user.branch:
            qs = qs.filter(repair_ticket__branch=user.branch)
        ticket_id = self.request.query_params.get("repair_ticket_id")
        if ticket_id:
            qs = qs.filter(repair_ticket_id=ticket_id)
        return qs.order_by("-created_at")