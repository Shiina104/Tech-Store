import json

from django.db.models import Count
from rest_framework import permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response

from apps.products.models import Category, Product, ProductStock, StockLog
from apps.products.serializers import CategorySerializer, ProductSerializer, ProductStockSerializer, StockLogSerializer
from apps.products.services import apply_product_filters
from common.paginators import BasePaginator
from common.perms import IsAdminOrBranchManager, IsSalerOrReceptionistOrManager


class CategoryViewSet(viewsets.ModelViewSet):
    queryset = Category.objects.all()
    serializer_class = CategorySerializer
    pagination_class = BasePaginator

    def get_queryset(self):
        queryset = super().get_queryset()
        # Public list shows only active; admin sees all
        user = self.request.user
        if self.action in ["list", "retrieve"] and not (user.is_authenticated and getattr(user, "role", None) in ["admin", "branch_manager"]):
            queryset = queryset.filter(active=True)
        return queryset.annotate(products_count=Count('products', distinct=True))

    def get_permissions(self):
        if self.action in ["list", "retrieve"]:
            return [permissions.AllowAny()]
        return [IsAdminOrBranchManager()]

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        instance.active = False
        instance.save(update_fields=["active"])
        return Response(status=status.HTTP_204_NO_CONTENT)

    @action(methods=["post"], detail=True, url_path="activate")
    def activate(self, request, pk=None):
        instance = Category.objects.filter(pk=pk).first()
        if not instance:
            return Response({"error": "Kh\u00f4ng t\u00ecm th\u1ea5y danh m\u1ee5c."}, status=status.HTTP_404_NOT_FOUND)
        instance.active = True
        instance.save(update_fields=["active"])
        return Response({"message": "\u0110\u00e3 k\u00edch ho\u1ea1t danh m\u1ee5c."})


class ProductViewSet(viewsets.ModelViewSet):
    queryset = Product.objects.all().select_related("category")
    serializer_class = ProductSerializer
    pagination_class = BasePaginator
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get_permissions(self):
        if self.action in ["list", "retrieve", "by_category", "search"]:
            return [permissions.AllowAny()]
        return [IsAdminOrBranchManager()]

    def get_queryset(self):
        queryset = super().get_queryset()
        # Public actions see only active products; admin sees all
        user = self.request.user
        if self.action in ["list", "retrieve", "by_category", "search"] and not (user.is_authenticated and getattr(user, "role", None) in ["admin", "branch_manager", "saler", "receptionist", "technician"]):
            queryset = queryset.filter(active=True)
        return apply_product_filters(
            queryset,
            category_id=self.request.query_params.get("category_id"),
            keyword=self.request.query_params.get("q"),
            min_price=self.request.query_params.get("min_price"),
            max_price=self.request.query_params.get("max_price"),
        )

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        instance.active = False
        instance.save(update_fields=["active"])
        return Response(status=status.HTTP_204_NO_CONTENT)

    @action(methods=["post"], detail=True, url_path="activate")
    def activate(self, request, pk=None):
        instance = Product.objects.filter(pk=pk).first()
        if not instance:
            return Response({"error": "Kh\u00f4ng t\u00ecm th\u1ea5y s\u1ea3n ph\u1ea9m."}, status=status.HTTP_404_NOT_FOUND)
        instance.active = True
        instance.save(update_fields=["active"])
        return Response({"message": "\u0110\u00e3 k\u00edch ho\u1ea1t s\u1ea3n ph\u1ea9m."})

    def _parse_json_list(self, raw_value, field_name):
        if raw_value in (None, ""):
            return []
        if isinstance(raw_value, list):
            return raw_value
        try:
            parsed = json.loads(raw_value)
        except json.JSONDecodeError:
            raise ValueError(f"Invalid JSON for {field_name}")
        if not isinstance(parsed, list):
            raise ValueError(f"{field_name} must be a JSON array")
        return parsed

    def _build_multipart_payload(self, request):
        payload = {}
        for field in ["name", "category", "warranty_period", "description", "price", "selling_price"]:
            if field in request.data:
                payload[field] = request.data.get(field)

        active_value = request.data.get("active")
        if active_value is not None:
            payload["active"] = active_value

        details = self._parse_json_list(request.data.get("details_json"), "details_json")
        image_ops = self._parse_json_list(request.data.get("image_ops_json"), "image_ops_json")

        uploaded_files = request.FILES.getlist("new_images")
        for uploaded_file in uploaded_files:
            image_ops.append({"image": uploaded_file})

        payload["details"] = details
        payload["images"] = image_ops
        return payload

    def create(self, request, *args, **kwargs):
        if request.content_type and request.content_type.startswith("multipart/form-data"):
            try:
                data = self._build_multipart_payload(request)
            except ValueError as exc:
                return Response({"error": str(exc)}, status=status.HTTP_400_BAD_REQUEST)

            serializer = self.get_serializer(data=data)
            serializer.is_valid(raise_exception=True)
            self.perform_create(serializer)
            headers = self.get_success_headers(serializer.data)
            return Response(serializer.data, status=status.HTTP_201_CREATED, headers=headers)

        return super().create(request, *args, **kwargs)

    def partial_update(self, request, *args, **kwargs):
        if request.content_type and request.content_type.startswith("multipart/form-data"):
            try:
                data = self._build_multipart_payload(request)
            except ValueError as exc:
                return Response({"error": str(exc)}, status=status.HTTP_400_BAD_REQUEST)

            instance = self.get_object()
            serializer = self.get_serializer(instance, data=data, partial=True)
            serializer.is_valid(raise_exception=True)
            self.perform_update(serializer)
            return Response(serializer.data)

        return super().partial_update(request, *args, **kwargs)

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
        if not branch_id and request.user.role == "branch_manager":
            branch_id = request.user.branch_id
        quantity = request.data.get("quantity")
        note = request.data.get("note", "")

        if not branch_id:
            return Response({"error": "branch_id is required."}, status=status.HTTP_400_BAD_REQUEST)
        if quantity is None:
            return Response({"error": "quantity is required."}, status=status.HTTP_400_BAD_REQUEST)

        quantity = int(quantity)

        stock, created = ProductStock.objects.get_or_create(
            product_id=pk,
            branch_id=branch_id,
            defaults={"quantity": quantity},
        )

        if created:
            qty_before = 0
            change_type = "import"
        else:
            qty_before = stock.quantity
            change_type = "manual"
            stock.quantity = quantity
            stock.save()

        StockLog.objects.create(
            product_id=pk,
            branch_id=branch_id,
            change_type=change_type,
            quantity_before=qty_before,
            quantity_change=quantity - qty_before,
            quantity_after=quantity,
            note=note,
            created_by=request.user,
        )

        return Response(ProductStockSerializer(stock).data)
    
    @action(methods=["post"], detail=True, url_path="import-stock")
    def import_stock(self, request, pk):
        if request.user.role not in ["branch_manager", "admin"]:
            return Response({"error": "Not allowed to import stock"}, status=status.HTTP_403_FORBIDDEN)

        branch_id = request.data.get("branch_id")
        if not branch_id and request.user.role == "branch_manager":
            branch_id = request.user.branch_id
        quantity = request.data.get("quantity")
        note = request.data.get("note", "")

        if not branch_id:
            return Response({"error": "branch_id is required."}, status=status.HTTP_400_BAD_REQUEST)
        if quantity is None:
            return Response({"error": "quantity is required."}, status=status.HTTP_400_BAD_REQUEST)

        quantity = int(quantity)

        stock, created = ProductStock.objects.get_or_create(
            product_id=pk,
            branch_id=branch_id,
            defaults={"quantity": quantity},
        )

        if created:
            qty_before = 0
            change_type = "import"
        else:
            qty_before = stock.quantity
            change_type = "import"
            stock.quantity += quantity
            stock.save()

        StockLog.objects.create(
            product_id=pk,
            branch_id=branch_id,
            change_type=change_type,
            quantity_before=qty_before,
            quantity_change=quantity,
            quantity_after=qty_before + quantity,
            note=note,
            created_by=request.user,
        )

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
        q = self.request.query_params.get("q")
        if q:
            queryset = queryset.filter(product__name__icontains=q)

        return queryset

    @action(methods=["get"], detail=False, url_path=r"low-stock/(?P<branch_id>[^/.]+)")
    def low_stock_by_branch(self, request, branch_id):
        threshold = request.query_params.get("threshold", 10)
        stocks = self.get_queryset().filter(branch_id=branch_id, quantity__lte=threshold)
        serializer = self.get_serializer(stocks, many=True)
        return Response(serializer.data)


class StockLogViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = StockLog.objects.select_related("product", "branch", "created_by").all()
    serializer_class = StockLogSerializer
    pagination_class = BasePaginator
    permission_classes = [IsAdminOrBranchManager]

    def get_queryset(self):
        queryset = super().get_queryset()
        user = self.request.user

        if user.role == "branch_manager":
            queryset = queryset.filter(branch=user.branch)

        product_id = self.request.query_params.get("product_id")
        branch_id = self.request.query_params.get("branch_id")
        change_type = self.request.query_params.get("change_type")

        if product_id:
            queryset = queryset.filter(product_id=product_id)
        if branch_id:
            queryset = queryset.filter(branch_id=branch_id)
        if change_type:
            queryset = queryset.filter(change_type=change_type)

        return queryset.order_by("-created_at")
