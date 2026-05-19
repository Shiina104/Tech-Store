from rest_framework import serializers

from apps.products.models import Category, Product, ProductDetail, ProductImage, ProductStock, StockLog


class CategorySerializer(serializers.ModelSerializer):
    products_count = serializers.SerializerMethodField()

    class Meta:
        model = Category
        fields = ["id", "name", "description", "active", "products_count"]
        read_only_fields = ["id"]

    def get_products_count(self, obj):
        return getattr(obj, 'products_count', 0)


class ProductImageSerializer(serializers.ModelSerializer):
    id = serializers.IntegerField(required=False)
    delete = serializers.BooleanField(required=False, default=False, write_only=True)

    class Meta:
        model = ProductImage
        fields = ["id", "image", "delete", "active"]
        read_only_fields = ["product"]
        extra_kwargs = {
            "image": {"required": False},
            "active": {"required": False},
        }

    def to_representation(self, instance):
        ret = super().to_representation(instance)
        try:
            ret["image"] = instance.image.url if instance.image else ""
        except Exception:
            pass
        return ret


class ProductDetailSerializer(serializers.ModelSerializer):
    id = serializers.IntegerField(required=False)
    delete = serializers.BooleanField(required=False, default=False, write_only=True)

    class Meta:
        model = ProductDetail
        fields = ["id", "name", "description", "delete", "active"]
        read_only_fields = ["product"]
        extra_kwargs = {
            "name": {"required": False},
            "description": {"required": False},
            "active": {"required": False},
        }


class ProductStockSerializer(serializers.ModelSerializer):
    branch_name = serializers.CharField(source="branch.name", read_only=True)
    product_name = serializers.CharField(source="product.name", read_only=True)

    class Meta:
        model = ProductStock
        fields = ["id", "product", "product_name", "branch", "branch_name", "quantity", "active"]
        read_only_fields = ["id"]


class ProductSerializer(serializers.ModelSerializer):
    images = ProductImageSerializer(source="product_images", many=True, required=False)
    details = ProductDetailSerializer(source="product_details", many=True, required=False)
    stock_info = ProductStockSerializer(source="product_stocks", many=True, read_only=True)

    class Meta:
        model = Product
        fields = [
            "id",
            "name",
            "category",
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

    def create(self, validated_data):
        images_data = validated_data.pop("product_images", [])
        details_data = validated_data.pop("product_details", [])

        product = Product.objects.create(**validated_data)

        for detail in details_data:
            detail.pop("id", None)
            detail.pop("delete", None)
            ProductDetail.objects.create(product=product, **detail)

        for image in images_data:
            image.pop("id", None)
            image.pop("delete", None)
            ProductImage.objects.create(product=product, **image)

        return product

    def update(self, instance, validated_data):
        images_data = validated_data.pop("product_images", None)
        details_data = validated_data.pop("product_details", None)

        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()

        # Smart nested update: keep existing records, only add/update/delete by id.
        if details_data is not None:
            detail_map = {item.id: item for item in instance.product_details.all()}
            for detail in details_data:
                detail_id = detail.pop("id", None)
                should_delete = detail.pop("delete", False)

                if detail_id:
                    detail_obj = detail_map.get(detail_id)
                    if not detail_obj:
                        raise serializers.ValidationError({"details": f"Detail id={detail_id} does not belong to this product."})
                    if should_delete:
                        detail_obj.delete()
                        continue

                    for field in ["name", "description", "active"]:
                        if field in detail:
                            setattr(detail_obj, field, detail[field])
                    detail_obj.save()
                    continue

                if should_delete:
                    continue

                if not detail.get("name"):
                    raise serializers.ValidationError({"details": "New detail requires 'name'."})
                ProductDetail.objects.create(product=instance, **detail)

        if images_data is not None:
            image_map = {item.id: item for item in instance.product_images.all()}
            for image in images_data:
                image_id = image.pop("id", None)
                should_delete = image.pop("delete", False)

                if image_id:
                    image_obj = image_map.get(image_id)
                    if not image_obj:
                        raise serializers.ValidationError({"images": f"Image id={image_id} does not belong to this product."})
                    if should_delete:
                        image_obj.delete()
                        continue

                    for field in ["image", "active"]:
                        if field in image:
                            setattr(image_obj, field, image[field])
                    image_obj.save()
                    continue

                if should_delete:
                    continue

                if not image.get("image"):
                    raise serializers.ValidationError({"images": "New image requires 'image'."})
                ProductImage.objects.create(product=instance, **image)

        return instance


class StockLogSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source='product.name', read_only=True)
    branch_name = serializers.CharField(source='branch.name', read_only=True)
    created_by_username = serializers.CharField(source='created_by.username', read_only=True)
    change_type_label = serializers.CharField(source='get_change_type_display', read_only=True)

    class Meta:
        model = StockLog
        fields = [
            'id', 'product', 'product_name', 'branch', 'branch_name',
            'change_type', 'change_type_label',
            'quantity_before', 'quantity_change', 'quantity_after',
            'note', 'created_by', 'created_by_username', 'created_at',
        ]
        read_only_fields = ['id', 'created_at']
