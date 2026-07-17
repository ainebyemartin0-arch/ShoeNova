from django.urls import path
from .views import DashboardOverviewView, AdminOrderListView, AdminOrderUpdateView

urlpatterns = [
    path('overview/', DashboardOverviewView.as_view(), name='dashboard-overview'),
    path('orders/', AdminOrderListView.as_view(), name='admin-orders-list'),
    path('orders/<int:pk>/update/', AdminOrderUpdateView.as_view(), name='admin-order-update'),
]
