from rest_framework import serializers

from apps.orders.models import Wishlist, WishlistItem


class WishlistItemSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source="product.name", read_only=True)
    product_selling_price = serializers.DecimalField(
        source="product.selling_price", max_digits=15, decimal_places=2, read_only=True
    )
    product_image = serializers.SerializerMethodField()
    stock_quantity = serializers.SerializerMethodField()

    def get_product_image(self, obj):
        image_obj = obj.product.product_images.filter(active=True).first()
        if not image_obj:
            return None
        return str(image_obj.image)

    def get_stock_quantity(self, obj):
        return sum(stock.quantity for stock in obj.product.product_stocks.filter(active=True))

    class Meta:
        model = WishlistItem
        fields = [
            "id",
            "product",
            "product_name",
            "product_selling_price",
            "product_image",
            "stock_quantity",
            "active",
        ]
        read_only_fields = ["id"]


class WishlistSerializer(serializers.ModelSerializer):
    items = WishlistItemSerializer(source="wishlist_items", many=True, read_only=True)
    total_items = serializers.SerializerMethodField()

    class Meta:
        model = Wishlist
        fields = ["id", "customer", "items", "total_items", "created_at", "updated_at"]
        read_only_fields = ["id", "customer", "created_at", "updated_at"]

    def get_total_items(self, obj):
        return obj.wishlist_items.filter(active=True).count()
