from rest_framework import serializers

from apps.orders.models import Cart, CartItem


class CartItemSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source='product.name', read_only=True)
    product_selling_price = serializers.DecimalField(source='product.selling_price', max_digits=15, decimal_places=2, read_only=True)
    product_image = serializers.SerializerMethodField()
    stock_quantity = serializers.SerializerMethodField()
    subtotal = serializers.DecimalField(max_digits=15, decimal_places=2, read_only=True)

    def get_product_image(self, obj):
        image_obj = obj.product.product_images.filter(active=True).first()
        if not image_obj:
            return None
        return str(image_obj.image)

    def get_stock_quantity(self, obj):
        return sum(stock.quantity for stock in obj.product.product_stocks.filter(active=True))

    class Meta:
        model = CartItem
        fields = [
            'id',
            'product',
            'product_name',
            'product_selling_price',
            'product_image',
            'stock_quantity',
            'quantity',
            'subtotal',
            'active',
        ]
        read_only_fields = ['id']


class CartSerializer(serializers.ModelSerializer):
    items = CartItemSerializer(source='cart_items', many=True, read_only=True)
    total_amount = serializers.SerializerMethodField()
    total_items = serializers.SerializerMethodField()

    class Meta:
        model = Cart
        fields = ['id', 'customer', 'items', 'total_amount', 'total_items', 'created_at', 'updated_at']
        read_only_fields = ['id', 'customer', 'created_at', 'updated_at']

    def get_total_amount(self, obj):
        return sum(item.subtotal for item in obj.cart_items.filter(active=True))

    def get_total_items(self, obj):
        return obj.cart_items.filter(active=True).count()
