from django.contrib import admin
from .models import Product, Order, Item


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):

    list_display = (
        'id',
        'name',
        'category',
        'price',
        'original_price',
        'discount',
        'stock'
    )

    list_editable = (
        'price',
        'original_price',
        'stock'
    )

    search_fields = ('name', 'category')

    list_filter = ('category',)

    list_per_page = 50

    @admin.display(description='Discount')
    def discount(self, obj):
        return f'{obj.discount_percentage}%'


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):

    list_display = (
        'id',
        'user',
        'total',
        'status',
        'created'
    )

    list_filter = ('status', 'created')


@admin.register(Item)
class ItemAdmin(admin.ModelAdmin):

    list_display = (
        'id',
        'order',
        'product',
        'quantity',
        'price'
    )