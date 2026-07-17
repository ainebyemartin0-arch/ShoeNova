from django.urls import path
from .views import CartView

urlpatterns = [
    path('', CartView.as_view(), name='cart'),
    path('items/<int:item_id>/remove/', CartView.as_view(), name='remove-cart-item'),
]
