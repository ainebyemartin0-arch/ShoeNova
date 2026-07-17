from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static
from . import views

urlpatterns = [
    # Frontend Routes
    path('', views.index, name='index'),
    path('shop', views.shop, name='shop'),
    path('product/<slug:slug>/', views.product_detail_page, name='product_detail_page'),
    path('cart', views.cart_page, name='cart_page'),
    path('checkout', views.checkout_page, name='checkout_page'),
    path('login', views.login_page, name='login_page'),
    path('register', views.register_page, name='register_page'),
    path('forgot-password', views.forgot_password_page, name='forgot_password_page'),
    path('account', views.account_page, name='account_page'),
    path('wishlist', views.wishlist_page, name='wishlist_page'),
    path('admin-panel', views.admin_page, name='admin_page'),
    
    # API & Auth Routes
    path('admin/', admin.site.urls),
    path('api-auth/', include('rest_framework.urls')),
    path('api/v1/auth/', include('apps.accounts.urls')),
    path('api/v1/', include('apps.products.urls')),
    path('api/v1/cart/', include('apps.cart.urls')),
    path('api/v1/', include('apps.orders.urls')),
    path('api/v1/wishlist/', include('apps.wishlist.urls')),
    path('api/v1/products/', include('apps.reviews.urls')),
    path('api/v1/admin/', include('apps.dashboard.urls')),
    path('api/v1/notifications/', include('apps.notifications.urls')),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
