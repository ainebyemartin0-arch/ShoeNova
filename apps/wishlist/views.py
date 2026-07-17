from rest_framework import generics, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from .models import Wishlist
from apps.products.models import Product
from .serializers import WishlistSerializer

class WishlistView(generics.ListCreateAPIView):
    permission_classes = (IsAuthenticated,)
    serializer_class = WishlistSerializer

    def get_queryset(self):
        return Wishlist.objects.filter(user=self.request.user)

    def perform_create(self, serializer):
        product_id = self.request.data.get('product')
        product = Product.objects.get(id=product_id)
        # get_or_create prevents duplicates
        wishlist_item, created = Wishlist.objects.get_or_create(user=self.request.user, product=product)
        if not created:
            # If it already exists, we can treat this as a toggle (delete it)
            wishlist_item.delete()
            return Response(status=status.HTTP_204_NO_CONTENT)
        serializer.save(user=self.request.user, product=product)
        return Response(serializer.data, status=status.HTTP_201_CREATED)

class WishlistDeleteView(generics.DestroyAPIView):
    permission_classes = (IsAuthenticated,)
    
    def delete(self, request, product_id):
        try:
            item = Wishlist.objects.get(user=request.user, product_id=product_id)
            item.delete()
            return Response(status=status.HTTP_204_NO_CONTENT)
        except Wishlist.DoesNotExist:
            return Response({"error": "Item not in wishlist"}, status=status.HTTP_404_NOT_FOUND)
