from django.urls import path
from .views import WishlistView, WishlistDeleteView

urlpatterns = [
    path('', WishlistView.as_view(), name='wishlist'),
    path('<int:product_id>/remove/', WishlistDeleteView.as_view(), name='wishlist-remove'),
]
