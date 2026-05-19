from django.db.models import Q
from rest_framework import permissions, viewsets

from apps.invoices.models import Invoice
from apps.invoices.serializers import InvoiceSerializer
from common.paginators import BasePaginator


class InvoiceViewSet(viewsets.ReadOnlyModelViewSet):
    """
    Read-only viewset for invoices.
    - admin: sees all invoices
    - branch_manager: sees invoices for their branch (order invoices via saler's branch,
                      repair invoices via ticket's branch)
    - saler / receptionist: sees invoices where they are the staff member
    - customer: sees their own invoices
    """

    queryset = (
        Invoice.objects.filter(active=True)
        .select_related(
            'order', 'repair_ticket', 'customer', 'staff',
        )
        .all()
    )
    serializer_class = InvoiceSerializer
    pagination_class = BasePaginator
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        queryset = super().get_queryset()

        if user.role == 'admin':
            pass  # see everything
        elif user.role == 'branch_manager':
            if user.branch:
                queryset = queryset.filter(
                    Q(order__saler__staff_profile__branch=user.branch)
                    | Q(repair_ticket__branch=user.branch)
                )
        elif user.role in ('saler', 'receptionist'):
            queryset = queryset.filter(staff=user)
        elif user.role == 'customer':
            queryset = queryset.filter(customer=user)
        else:
            queryset = queryset.none()

        # Filters
        params = self.request.query_params
        invoice_type = params.get('invoice_type')
        from_date = params.get('from_date')
        to_date = params.get('to_date')

        order_id = params.get('order_id')
        repair_ticket_id = params.get('repair_ticket_id')

        if invoice_type:
            queryset = queryset.filter(invoice_type=invoice_type)
        if order_id:
            queryset = queryset.filter(order_id=order_id)
        if repair_ticket_id:
            queryset = queryset.filter(repair_ticket_id=repair_ticket_id)
        if from_date:
            queryset = queryset.filter(created_at__date__gte=from_date)
        if to_date:
            queryset = queryset.filter(created_at__date__lte=to_date)

        return queryset.order_by('-created_at')
