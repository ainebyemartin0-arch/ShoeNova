from django.urls import path
from .views import ReviewListView

urlpatterns = [
    path('<int:product_id>/reviews/', ReviewListView.as_view(), name='product-reviews'),
]
