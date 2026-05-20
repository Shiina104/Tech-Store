from django.db.models import Q


def apply_queue_ticket_filters(queryset, *, branch_id=None, customer_id=None, receptionist_id=None, status=None, search=None):
    if branch_id:
        queryset = queryset.filter(branch_id=branch_id)
    if customer_id:
        queryset = queryset.filter(customer_id=customer_id)
    if receptionist_id:
        queryset = queryset.filter(receptionist_id=receptionist_id)
    if status:
        statuses = [s.strip() for s in status.split(",") if s.strip()]
        queryset = queryset.filter(status__in=statuses)
    if search:
        queryset = queryset.filter(
            Q(customer_name__icontains=search) | Q(customer_phone__icontains=search)
        )
    return queryset


def apply_queue_log_filters(queryset, *, queue_ticket_id=None, receptionist_id=None, action=None):
    if queue_ticket_id:
        queryset = queryset.filter(queue_ticket_id=queue_ticket_id)
    if receptionist_id:
        queryset = queryset.filter(receptionist_id=receptionist_id)
    if action:
        queryset = queryset.filter(action=action)
    return queryset