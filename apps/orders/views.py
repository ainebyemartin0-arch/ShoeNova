from rest_framework import generics, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from .models import Order, OrderItem, Address
from .serializers import OrderSerializer, AddressSerializer
from apps.cart.models import Cart
from apps.notifications.models import Notification

class CheckoutView(APIView):
    permission_classes = (IsAuthenticated,)

    def post(self, request):
        address_id = request.data.get('address_id')
        payment_method = request.data.get('payment_method', 'MTN_MOMO')
        
        try:
            address = Address.objects.get(id=address_id, user=request.user)
        except Address.DoesNotExist:
            return Response({"error": "Invalid address"}, status=status.HTTP_400_BAD_REQUEST)

        try:
            cart = Cart.objects.get(user=request.user)
        except Cart.DoesNotExist:
            return Response({"error": "Cart is empty"}, status=status.HTTP_400_BAD_REQUEST)

        if not cart.items.exists():
            return Response({"error": "Cart is empty"}, status=status.HTTP_400_BAD_REQUEST)

        total_price = sum(item.total_price for item in cart.items.all())
        order = Order.objects.create(
            user=request.user, 
            address=address, 
            total_price=total_price, 
            status='CONFIRMED',
            payment_method=payment_method
        )

        for cart_item in cart.items.all():
            price = cart_item.variant.sale_price if cart_item.variant.sale_price else cart_item.variant.price
            OrderItem.objects.create(order=order, variant=cart_item.variant, quantity=cart_item.quantity, price=price)

        cart.items.all().delete()
        
        Notification.objects.create(
            user=request.user, 
            title="Order Confirmed!", 
            message=f"Your order #{order.id} has been confirmed. Total: UGX {total_price}. Paid via {payment_method}.", 
            notification_type='ORDER'
        )

        serializer = OrderSerializer(order)
        return Response(serializer.data, status=status.HTTP_201_CREATED)

class OrderListView(generics.ListAPIView):
    permission_classes = (IsAuthenticated,)
    serializer_class = OrderSerializer
    def get_queryset(self):
        return Order.objects.filter(user=self.request.user).order_by('-created_at')

class OrderCancelView(APIView):
    permission_classes = (IsAuthenticated,)
    def post(self, request, pk):
        try:
            order = Order.objects.get(pk=pk, user=request.user)
            if order.status in ['PENDING', 'CONFIRMED']:
                order.status = 'CANCELLED'
                order.save()
                Notification.objects.create(user=request.user, title="Order Cancelled", message=f"Your order #{order.id} has been cancelled.", notification_type='ORDER')
                return Response({"message": "Order cancelled successfully"}, status=status.HTTP_200_OK)
            return Response({"error": "Order cannot be cancelled at this stage"}, status=status.HTTP_400_BAD_REQUEST)
        except Order.DoesNotExist:
            return Response({"error": "Order not found"}, status=status.HTTP_404_NOT_FOUND)

class AddressListView(generics.ListCreateAPIView):
    permission_classes = (IsAuthenticated,)
    serializer_class = AddressSerializer
    def get_queryset(self):
        return Address.objects.filter(user=self.request.user)
    def perform_create(self, serializer):
        serializer.save(user=self.request.user)

class AddressDeleteView(generics.DestroyAPIView):
    permission_classes = (IsAuthenticated,)
    queryset = Address.objects.all()
    def get_queryset(self):
        return Address.objects.filter(user=self.request.user)
