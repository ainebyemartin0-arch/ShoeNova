from django.urls import path
from .views import CheckoutView, OrderListView, AddressListView, AddressDeleteView, OrderCancelView

urlpatterns = [
    path('checkout/', CheckoutView.as_view(), name='checkout'),
    path('orders/', OrderListView.as_view(), name='orders-list'),
    path('orders/<int:pk>/cancel/', OrderCancelView.as_view(), name='order-cancel'),
    path('addresses/', AddressListView.as_view(), name='addresses-list'),
    path('addresses/<int:pk>/', AddressDeleteView.as_view(), name='address-delete'),
]
