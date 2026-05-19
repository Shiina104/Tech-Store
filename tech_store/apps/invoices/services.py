"""
Invoice creation service.

Call create_order_invoice() after an Order's payment_status transitions to 'paid'.
Call create_repair_invoice() after a RepairTicket's payment_status transitions to 'paid'.
"""

from decimal import Decimal

from django.db.models import DecimalField, ExpressionWrapper, F, Sum


def _decimal(value):
    if value is None:
        return Decimal('0')
    return Decimal(str(value))


def create_order_invoice(order, staff, amount_paid=None):
    """
    Create an Invoice for a paid Order.
    - Calculates cost from product.price * quantity for each OrderItem.
    - profit = total_amount - cost_amount
    - change_amount = max(0, amount_paid - total_amount)
    """
    from apps.invoices.models import Invoice

    # Prevent duplicate invoices
    if hasattr(order, 'invoice') and order.invoice is not None:
        return order.invoice

    total = _decimal(order.total_amount)
    paid = _decimal(amount_paid) if amount_paid is not None else total

    # Cost = sum of purchase price × qty for each item
    cost = sum(
        _decimal(item.product.price) * _decimal(item.quantity)
        for item in order.order_items.select_related('product').all()
    )

    change = max(Decimal('0'), paid - total)
    profit = total - _decimal(cost)

    # Customer snapshot
    customer = order.customer
    if customer:
        full = f"{customer.first_name} {customer.last_name}".strip()
        cust_name = full or customer.username
        cust_phone = getattr(customer, 'phone', None) or order.customer_phone
    else:
        cust_name = order.customer_name
        cust_phone = order.customer_phone

    return Invoice.objects.create(
        invoice_type='order',
        order=order,
        customer=customer,
        customer_name=cust_name,
        customer_phone=cust_phone,
        staff=staff,
        total_amount=total,
        amount_paid=paid,
        change_amount=change,
        cost_amount=_decimal(cost),
        profit=profit,
    )


def create_repair_invoice(ticket, staff, amount_paid=None):
    """
    Create an Invoice for a paid RepairTicket.
    - Calculates cost from product.price * quantity for every RepairStepUse linked to this ticket.
    - profit = actual_cost - cost_amount
    - change_amount = max(0, amount_paid - total_amount)
    """
    from apps.invoices.models import Invoice
    from apps.repairs.models import RepairStepUse

    # Prevent duplicate invoices
    if hasattr(ticket, 'invoice') and ticket.invoice is not None:
        return ticket.invoice

    total = _decimal(ticket.actual_cost)
    paid = _decimal(amount_paid) if amount_paid is not None else total

    # Material cost = sum of purchase price × qty for all step uses
    cost_agg = (
        RepairStepUse.objects
        .filter(step__work_log__repair_ticket=ticket)
        .select_related('product')
        .aggregate(
            total=Sum(
                ExpressionWrapper(
                    F('product__price') * F('quantity'),
                    output_field=DecimalField(max_digits=15, decimal_places=2),
                )
            )
        )
    )
    cost = _decimal(cost_agg['total'])

    change = max(Decimal('0'), paid - total)
    profit = total - cost

    # Customer snapshot
    customer = ticket.customer
    if customer:
        full = f"{customer.first_name} {customer.last_name}".strip()
        cust_name = full or customer.username
        cust_phone = getattr(customer, 'phone', None) or ticket.customer_phone
    else:
        cust_name = ticket.customer_name
        cust_phone = ticket.customer_phone

    return Invoice.objects.create(
        invoice_type='repair',
        repair_ticket=ticket,
        customer=customer,
        customer_name=cust_name,
        customer_phone=cust_phone,
        staff=staff,
        total_amount=total,
        amount_paid=paid,
        change_amount=change,
        cost_amount=cost,
        profit=profit,
    )
