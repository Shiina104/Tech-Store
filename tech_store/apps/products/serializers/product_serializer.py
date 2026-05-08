from rest_framework import serializers

from apps.products.models import Category, Product, ProductDetail, ProductImage, ProductStock


class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ["id", "name", "description", "active"]
        read_only_fields = ["id"]


class ProductImageSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProductImage
        fields = ["id", "product", "image", "active"]
        read_only_fields = ["id"]


class ProductDetailSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProductDetail
        fields = ["id", "product", "name", "description", "active"]
        read_only_fields = ["id"]


class ProductStockSerializer(serializers.ModelSerializer):
    branch_name = serializers.CharField(source="branch.name", read_only=True)
    product_name = serializers.CharField(source="product.name", read_only=True)

    class Meta:
        model = ProductStock
        fields = ["id", "product", "product_name", "branch", "branch_name", "quantity", "active"]
        read_only_fields = ["id"]


class ProductSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source="category.name", read_only=True)
    images = ProductImageSerializer(source="product_images", many=True, read_only=True)
    details = ProductDetailSerializer(source="product_details", many=True, read_only=True)
    stock_info = ProductStockSerializer(source="product_stocks", many=True, read_only=True)

    class Meta:
        model = Product
        fields = [
            "id",
            "name",
            "category",
            "category_name",
            "warranty_period",
            "description",
            "price",
            "selling_price",
            "active",
            "images",
            "details",
            "stock_info",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]
