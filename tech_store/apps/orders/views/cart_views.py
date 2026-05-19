from rest_framework import permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from apps.orders.models import Cart, CartItem
from apps.orders.serializers import CartSerializer, CartItemSerializer


class CartViewSet(viewsets.ViewSet):
    permission_classes = [permissions.IsAuthenticated]

    def _get_cart(self, user):
        cart, _ = Cart.objects.get_or_create(customer=user)
        return cart

    @action(methods=['get'], detail=False, url_path='my-cart')
    def my_cart(self, request):
        """Lấy giỏ hàng hiện tại của customer."""
        cart = self._get_cart(request.user)
        return Response(CartSerializer(cart).data)

    @action(methods=['post'], detail=False, url_path='add-item')
    def add_item(self, request):
        """Thêm sản phẩm vào giỏ. Nếu đã có thì cộng dồn quantity."""
        cart = self._get_cart(request.user)
        product_id = request.data.get('product_id')
        quantity = int(request.data.get('quantity', 1))

        if not product_id:
            return Response({'error': 'product_id is required.'}, status=status.HTTP_400_BAD_REQUEST)
        if quantity < 1:
            return Response({'error': 'quantity must be at least 1.'}, status=status.HTTP_400_BAD_REQUEST)

        item, created = CartItem.objects.get_or_create(
            cart=cart,
            product_id=product_id,
            defaults={'quantity': quantity},
        )
        if not created:
            item.quantity += quantity
            item.save()

        return Response(CartSerializer(cart).data, status=status.HTTP_200_OK)

    @action(methods=['post'], detail=False, url_path=r'update-item/(?P<item_id>[^/.]+)')
    def update_item(self, request, item_id):
        """Cập nhật số lượng sản phẩm trong giỏ. quantity=0 sẽ xóa item."""
        cart = self._get_cart(request.user)
        quantity = int(request.data.get('quantity', 1))

        try:
            item = CartItem.objects.get(id=item_id, cart=cart)
        except CartItem.DoesNotExist:
            return Response({'error': 'Item not found in cart.'}, status=status.HTTP_404_NOT_FOUND)

        if quantity <= 0:
            item.delete()
        else:
            item.quantity = quantity
            item.save()

        return Response(CartSerializer(cart).data)

    @action(methods=['post'], detail=False, url_path=r'remove-item/(?P<item_id>[^/.]+)')
    def remove_item(self, request, item_id):
        """Xóa sản phẩm khỏi giỏ."""
        cart = self._get_cart(request.user)

        try:
            item = CartItem.objects.get(id=item_id, cart=cart)
        except CartItem.DoesNotExist:
            return Response({'error': 'Item not found in cart.'}, status=status.HTTP_404_NOT_FOUND)

        item.delete()
        return Response(CartSerializer(cart).data)

    @action(methods=['post'], detail=False, url_path='clear')
    def clear_cart(self, request):
        """Xóa toàn bộ giỏ hàng."""
        cart = self._get_cart(request.user)
        cart.cart_items.all().delete()
        return Response(CartSerializer(cart).data)
