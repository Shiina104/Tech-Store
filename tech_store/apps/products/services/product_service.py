from django.db.models import Q


def apply_product_filters(queryset, *, category_id=None, keyword=None, min_price=None, max_price=None):
    if category_id:
        queryset = queryset.filter(category_id=category_id)
    if keyword:
        queryset = queryset.filter(Q(name__icontains=keyword) | Q(description__icontains=keyword))
    if min_price:
        queryset = queryset.filter(selling_price__gte=min_price)
    if max_price:
        queryset = queryset.filter(selling_price__lte=max_price)
    return queryset
