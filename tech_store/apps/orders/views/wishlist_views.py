from rest_framework import permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from apps.orders.models import Wishlist, WishlistItem
from apps.orders.serializers import WishlistSerializer


class WishlistViewSet(viewsets.ViewSet):
    permission_classes = [permissions.IsAuthenticated]

    def _get_wishlist(self, user):
        wishlist, _ = Wishlist.objects.get_or_create(customer=user)
        return wishlist

    @action(methods=["get"], detail=False, url_path="my-wishlist")
    def my_wishlist(self, request):
        wishlist = self._get_wishlist(request.user)
        return Response(WishlistSerializer(wishlist).data)

    @action(methods=["post"], detail=False, url_path="add-item")
    def add_item(self, request):
        wishlist = self._get_wishlist(request.user)
        product_id = request.data.get("product_id")

        if not product_id:
            return Response({"error": "product_id is required."}, status=status.HTTP_400_BAD_REQUEST)

        WishlistItem.objects.get_or_create(
            wishlist=wishlist,
            product_id=product_id,
        )

        return Response(WishlistSerializer(wishlist).data, status=status.HTTP_200_OK)

    @action(methods=["post"], detail=False, url_path=r"remove-item/(?P<item_id>[^/.]+)")
    def remove_item(self, request, item_id):
        wishlist = self._get_wishlist(request.user)

        try:
            item = WishlistItem.objects.get(id=item_id, wishlist=wishlist)
        except WishlistItem.DoesNotExist:
            return Response({"error": "Item not found in wishlist."}, status=status.HTTP_404_NOT_FOUND)

        item.delete()
        return Response(WishlistSerializer(wishlist).data)

    @action(methods=["post"], detail=False, url_path="clear")
    def clear_wishlist(self, request):
        wishlist = self._get_wishlist(request.user)
        wishlist.wishlist_items.all().delete()
        return Response(WishlistSerializer(wishlist).data)
