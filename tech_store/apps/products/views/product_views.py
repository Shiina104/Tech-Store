from rest_framework import permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from apps.products.models import Category, Product, ProductStock
from apps.products.serializers import CategorySerializer, ProductSerializer, ProductStockSerializer
from apps.products.services import apply_product_filters
from common.paginators import BasePaginator
from common.perms import IsAdminOrBranchManager, IsSalerOrReceptionistOrManager


class CategoryViewSet(viewsets.ModelViewSet):
    queryset = Category.objects.filter(active=True).all()
    serializer_class = CategorySerializer
    pagination_class = BasePaginator

    def get_permissions(self):
        if self.action in ["list", "retrieve"]:
            return [permissions.AllowAny()]
        return [IsAdminOrBranchManager()]


class ProductViewSet(viewsets.ModelViewSet):
    queryset = Product.objects.filter(active=True).select_related("category").all()
    serializer_class = ProductSerializer
    pagination_class = BasePaginator

    def get_permissions(self):
        if self.action in ["list", "retrieve", "by_category", "search"]:
            return [permissions.AllowAny()]
        return [IsAdminOrBranchManager()]

    def get_queryset(self):
        return apply_product_filters(
            super().get_queryset(),
            category_id=self.request.query_params.get("category_id"),
            keyword=self.request.query_params.get("q"),
            min_price=self.request.query_params.get("min_price"),
            max_price=self.request.query_params.get("max_price"),
        )

    @action(methods=["get"], detail=False, url_path=r"by-category/(?P<category_id>[^/.]+)")
    def by_category(self, request, category_id):
        products = self.get_queryset().filter(category_id=category_id)
        page = self.paginate_queryset(products)
        serializer = self.get_serializer(page, many=True)
        return self.get_paginated_response(serializer.data)

    @action(methods=["get"], detail=True, url_path=r"stock/(?P<branch_id>[^/.]+)")
    def stock_at_branch(self, request, pk, branch_id):
        try:
            stock = ProductStock.objects.get(product_id=pk, branch_id=branch_id, active=True)
            serializer = ProductStockSerializer(stock)
            return Response(serializer.data)
        except ProductStock.DoesNotExist:
            return Response({"quantity": 0})

    @action(methods=["post"], detail=True, url_path="update-stock")
    def update_stock(self, request, pk):
        if request.user.role not in ["saler", "branch_manager", "admin"]:
            return Response({"error": "Not allowed to update stock"}, status=status.HTTP_403_FORBIDDEN)

        branch_id = request.data.get("branch_id")
        quantity = request.data.get("quantity")

        stock, created = ProductStock.objects.get_or_create(
            product_id=pk,
            branch_id=branch_id,
            defaults={"quantity": quantity},
        )
        if not created:
            stock.quantity = quantity
            stock.save()

        return Response(ProductStockSerializer(stock).data)


class StockViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = ProductStock.objects.filter(active=True).select_related("product", "branch").all()
    serializer_class = ProductStockSerializer
    pagination_class = BasePaginator
    permission_classes = [IsSalerOrReceptionistOrManager]

    def get_queryset(self):
        queryset = super().get_queryset()
        branch_id = self.request.query_params.get("branch_id")
        product_id = self.request.query_params.get("product_id")
        low_stock = self.request.query_params.get("low_stock")

        if branch_id:
            queryset = queryset.filter(branch_id=branch_id)
        if product_id:
            queryset = queryset.filter(product_id=product_id)
        if low_stock:
            queryset = queryset.filter(quantity__lte=low_stock)

        return queryset

    @action(methods=["get"], detail=False, url_path=r"low-stock/(?P<branch_id>[^/.]+)")
    def low_stock_by_branch(self, request, branch_id):
        threshold = request.query_params.get("threshold", 10)
        stocks = self.get_queryset().filter(branch_id=branch_id, quantity__lte=threshold)
        serializer = self.get_serializer(stocks, many=True)
        return Response(serializer.data)
