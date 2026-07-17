from django.urls import path
from .views import CategoryListView, BrandListView, ProductListView, ProductDetailView

urlpatterns = [
    path('categories/', CategoryListView.as_view(), name='categories-list'),
    path('brands/', BrandListView.as_view(), name='brands-list'),
    path('products/', ProductListView.as_view(), name='products-list'),
    path('products/<slug:slug>/', ProductDetailView.as_view(), name='product-detail'),
]
