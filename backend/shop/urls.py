from django.urls import path
from django.contrib import admin
from django.contrib.auth.models import User
from django.contrib.auth import authenticate
from django.db import transaction
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated, IsAdminUser
from rest_framework.response import Response
from rest_framework.authtoken.models import Token
from .models import Product, Order, Item


# User Registration
@api_view(['POST'])
def register(r):
    u = str(r.data.get('username', '')).strip()
    p = str(r.data.get('password', ''))

    if not u or len(p) < 8 or User.objects.filter(username=u).exists():
        return Response({
            'error': 'Unique username and password of 8+ characters required'
        }, status=400)

    user = User.objects.create_user(username=u, password=p)

    return Response({
        'token': Token.objects.create(user=user).key,
        'staff': False
    })


# User Login
@api_view(['POST'])
def login(r):
    user = authenticate(
        username=r.data.get('username'),
        password=r.data.get('password')
    )

    if not user:
        return Response({
            'error': 'Invalid credentials'
        }, status=400)

    return Response({
        'token': Token.objects.get_or_create(user=user)[0].key,
        'staff': user.is_staff
    })


# Products API with Discount
@api_view(['GET'])
def products(r):

    data = []

    for p in Product.objects.all():

        data.append({
            'id': p.id,
            'name': p.name,
            'description': p.description,
            'category': p.category,
            'price': p.price,
            'original_price': p.original_price,
            'discount_percentage': p.discount_percentage,
            'stock': p.stock,
            'icon': p.icon
        })

    return Response(data)


# Orders API
@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated])
def orders(r):

    if r.method == 'GET':
        return Response(list(
            Order.objects.filter(user=r.user).values(
                'id',
                'created',
                'total',
                'status'
            )
        ))

    try:
        cart = r.data['items']
        quantities = {}

        for x in cart:
            k = int(x['id'])
            q = int(x['quantity'])

            if q <= 0:
                raise ValueError()

            quantities[k] = quantities.get(k, 0) + q

        if not quantities:
            raise ValueError()

        with transaction.atomic():

            rows = []
            total = 0

            for k, q in sorted(quantities.items()):

                p = Product.objects.select_for_update().get(pk=k)

                if p.stock < q:
                    raise ValueError('Insufficient stock')

                rows.append((p, q))
                total += p.price * q

            o = Order.objects.create(
                user=r.user,
                total=total
            )

            for p, q in rows:

                Item.objects.create(
                    order=o,
                    product=p,
                    quantity=q,
                    price=p.price
                )

                p.stock -= q
                p.save(update_fields=['stock'])

        return Response({
            'id': o.id,
            'total': total
        }, status=201)

    except (
        ValueError,
        KeyError,
        TypeError,
        AssertionError,
        Product.DoesNotExist
    ):

        return Response({
            'error': 'Invalid cart or insufficient stock'
        }, status=400)

# Sales Analytics API
@api_view(['GET'])
@permission_classes([IsAdminUser])
def sales(r):

    return Response(list(
        Item.objects.values(
            'product__name',
            'product__category',
            'quantity',
            'price',
            'order__created',
            'order_id'
        )
    ))


# URL Patterns
urlpatterns = [

    path('admin/', admin.site.urls),

    path('api/register/', register),

    path('api/login/', login),

    path('api/products/', products),

    path('api/orders/', orders),

    path('api/sales/', sales),

]