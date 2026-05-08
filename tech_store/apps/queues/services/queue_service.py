def apply_queue_ticket_filters(queryset, *, branch_id=None, customer_id=None, receptionist_id=None, status=None):
    if branch_id:
        queryset = queryset.filter(branch_id=branch_id)
    if customer_id:
        queryset = queryset.filter(customer_id=customer_id)
    if receptionist_id:
        queryset = queryset.filter(receptionist_id=receptionist_id)
    if status:
        queryset = queryset.filter(status=status)
    return queryset


def apply_queue_log_filters(queryset, *, queue_ticket_id=None, receptionist_id=None, action=None):
    if queue_ticket_id:
        queryset = queryset.filter(queue_ticket_id=queue_ticket_id)
    if receptionist_id:
        queryset = queryset.filter(receptionist_id=receptionist_id)
    if action:
        queryset = queryset.filter(action=action)
    return queryset