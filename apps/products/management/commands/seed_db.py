import os
import requests
from django.core.management.base import BaseCommand
from django.core.files.base import ContentFile
from apps.products.models import Category, Brand, Product, ProductVariant, ProductImage

class Command(BaseCommand):
    help = 'Seeds the database with initial products and images'

    def handle(self, *args, **kwargs):
        if Product.objects.count() > 0:
            self.stdout.write(self.style.SUCCESS('Database already has products. Skipping seeding.'))
            return

        self.stdout.write('Seeding database...')
        cat_sneakers = Category.objects.create(name="Sneakers")
        cat_formal = Category.objects.create(name="Formal")
        cat_boots = Category.objects.create(name="Boots")
        cat_running = Category.objects.create(name="Running")
        cat_kids = Category.objects.create(name="Kids")

        brands = {
            "Nike": "https://placehold.co/200x200/0A0A0A/C9A84C/png?text=Nike",
            "Adidas": "https://placehold.co/200x200/0A0A0A/C9A84C/png?text=Adidas",
            "Clarks": "https://placehold.co/200x200/0A0A0A/C9A84C/png?text=Clarks",
        }
        brand_objs = {}
        for name, url in brands.items():
            b = Brand.objects.create(name=name)
            try:
                response = requests.get(url, timeout=10)
                if response.status_code == 200:
                    b.logo.save(f"{b.slug}.png", ContentFile(response.content), save=True)
            except Exception:
                pass
            brand_objs[name] = b

        products_data = [
            ("Air Max 90", cat_sneakers, "Nike", "M", True, True, "Classic Nike Air Max sneakers.", "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&q=80", [("AM90-BLK-42", 350000, 300000, 10, "42", "Black")]),
            ("Ultraboost 22", cat_running, "Adidas", "M", True, False, "Premium running shoes.", "https://images.unsplash.com/photo-1606107557195-0e29a4b5b4aa?w=800&q=80", [("UB22-BLU-42", 400000, None, 8, "42", "Blue")]),
            ("Air Force 1", cat_sneakers, "Nike", "W", True, True, "The legendary Air Force 1.", "https://images.unsplash.com/photo-1600269452121-4f2416e55c28?w=800&q=80", [("AF1-WHT-38", 320000, None, 15, "38", "White")]),
            ("Kids Court Royale", cat_kids, "Nike", "K", True, True, "Miniature version for kids.", "https://images.unsplash.com/photo-1551489186-cf8726f514f8?w=800&q=80", [("KR-KIDS-32", 150000, None, 20, "32", "White")]),
        ]

        for name, category, brand_name, gender, feat, new, desc, img_url, variants in products_data:
            brand = brand_objs.get(brand_name)
            p = Product.objects.create(name=name, category=category, brand=brand, gender=gender, is_featured=feat, is_new_arrival=new, description=desc)
            for v_data in variants:
                sku, price, sale, stock, size, color = v_data
                ProductVariant.objects.create(product=p, sku=sku, price=price, sale_price=sale, stock=stock, size=size, color=color)
            try:
                response = requests.get(img_url, timeout=10)
                if response.status_code == 200:
                    img = ProductImage(product=p, is_primary=True)
                    img.image.save(f"{p.slug}.jpg", ContentFile(response.content), save=True)
            except Exception:
                pass
            self.stdout.write(self.style.SUCCESS(f'Added {name}'))

        self.stdout.write(self.style.SUCCESS('✅ Database seeded successfully!'))

        # Create Superuser automatically
        from django.contrib.auth import get_user_model
        User = get_user_model()
        if not User.objects.filter(email="ainebyemartin0@gmail.com").exists():
            User.objects.create_superuser(
                email="ainebyemartin0@gmail.com",
                password="aine1234"
            )
            self.stdout.write(self.style.SUCCESS('✅ Superuser created: ainebyemartin0@gmail.com / aine1234'))
