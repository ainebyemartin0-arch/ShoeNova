from django.shortcuts import render

def index(request):
    return render(request, 'index.html')

def shop(request):
    return render(request, 'shop.html')

def product_detail_page(request, slug):
    return render(request, 'product.html', {'slug': slug})

def cart_page(request):
    return render(request, 'cart.html')

def checkout_page(request):
    return render(request, 'checkout.html')

def login_page(request):
    return render(request, 'login.html')

def register_page(request):
    return render(request, 'register.html')

def forgot_password_page(request):
    return render(request, 'forgot_password.html')

def account_page(request):
    return render(request, 'account/dashboard.html')

def wishlist_page(request):
    return render(request, 'wishlist.html')

def admin_page(request):
    return render(request, 'admin/dashboard.html')
