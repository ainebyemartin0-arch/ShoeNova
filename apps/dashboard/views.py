from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAdminUser
from rest_framework.generics import ListAPIView, RetrieveUpdateAPIView
from django.db.models import Sum, Count
from datetime import timedelta
from django.utils import timezone
from apps.products.models import Product
from apps.orders.models import Order
from apps.accounts.models import CustomUser
from apps.orders.serializers import OrderSerializer

class DashboardOverviewView(APIView):
    permission_classes = (IsAdminUser,)
    def get(self, request):
        total_revenue = Order.objects.filter(status__in=['CONFIRMED', 'SHIPPED', 'DELIVERED']).aggregate(Sum('total_price'))['total_price__sum'] or 0
        total_orders = Order.objects.count()
        total_products = Product.objects.count()
        total_customers = CustomUser.objects.filter(is_staff=False).count()

        today = timezone.now().date()
        sales_data = []
        for i in range(6, -1, -1):
            day = today - timedelta(days=i)
            orders = Order.objects.filter(created_at__date=day)
            revenue = orders.aggregate(Sum('total_price'))['total_price__sum'] or 0
            sales_data.append({'date': day.strftime('%a'), 'revenue': float(revenue), 'orders': orders.count()})

        recent_orders = Order.objects.all().order_by('-created_at')[:5]
        recent_orders_data = [{
            'id': o.id, 'customer': o.user.email, 'total_price': float(o.total_price),
            'status': o.status, 'date': o.created_at.strftime('%Y-%m-%d')
        } for o in recent_orders]

        return Response({
            'total_revenue': float(total_revenue), 'total_orders': total_orders,
            'total_products': total_products, 'total_customers': total_customers,
            'sales_data': sales_data, 'recent_orders': recent_orders_data
        })

class AdminOrderListView(ListAPIView):
    queryset = Order.objects.all().order_by('-created_at')
    serializer_class = OrderSerializer
    permission_classes = (IsAdminUser,)

class AdminOrderUpdateView(RetrieveUpdateAPIView):
    queryset = Order.objects.all()
    serializer_class = OrderSerializer
    permission_classes = (IsAdminUser,)
    http_method_names = ['patch']
