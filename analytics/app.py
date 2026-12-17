
from flask import Flask, request, jsonify
from flask_cors import CORS
import pandas as pd
import numpy as np
import matplotlib

matplotlib.use('Agg')

import matplotlib.pyplot as plt
import io
import base64

app = Flask(__name__)

CORS(app, origins=[
    'http://localhost:5173',
    'http://127.0.0.1:5173'
])


def create_chart(data, title, xlabel, color):

    fig, ax = plt.subplots(figsize=(10, 4))

    fig.patch.set_facecolor('#171b30')
    ax.set_facecolor('#171b30')

    if data.empty:
        ax.text(
            0.5, 0.5,
            'No sales data available',
            color='white',
            ha='center',
            transform=ax.transAxes
        )
    else:
        ax.barh(data.index, data.values, color=color)
        ax.invert_yaxis()

    ax.set_title(title, color='white', fontsize=16)
    ax.set_xlabel(xlabel, color='white')
    ax.tick_params(colors='white')

    ax.grid(axis='x', alpha=0.15)
    ax.set_axisbelow(True)

    for spine in ax.spines.values():
        spine.set_visible(False)

    fig.tight_layout()

    buffer = io.BytesIO()
    fig.savefig(buffer, format='png', dpi=120)
    plt.close(fig)

    return base64.b64encode(
        buffer.getvalue()
    ).decode()


@app.post('/analytics')
def analytics():

    df = pd.DataFrame(
        request.get_json(silent=True) or [],
        columns=[
            'product__name',
            'product__category',
            'quantity',
            'price',
            'order__created',
            'order_id'
        ]
    )

    df['price'] = pd.to_numeric(
        df['price'], errors='coerce'
    ).fillna(0)

    df['quantity'] = pd.to_numeric(
        df['quantity'], errors='coerce'
    ).fillna(0)

    df['revenue'] = df['price'] * df['quantity']

    total_revenue = float(np.sum(df['revenue']))
    total_orders = int(df['order_id'].nunique())
    total_units = int(df['quantity'].sum())

    average_order = (
        total_revenue / total_orders
        if total_orders else 0
    )

    product_revenue = (
        df.groupby('product__name')['revenue']
        .sum()
        .sort_values(ascending=False)
        .head(10)
    )

    top_products = (
        df.groupby('product__name')['quantity']
        .sum()
        .sort_values(ascending=False)
        .head(10)
    )

    df['date'] = pd.to_datetime(
        df['order__created'],
        errors='coerce',
        utc=True
    ).dt.tz_convert('Asia/Kolkata').dt.strftime('%Y-%m-%d')

    daily_sales = (
        df.groupby('date')['revenue']
        .sum()
        .sort_index()
    )

    category_revenue = (
        df.groupby('product__category')['revenue']
        .sum()
        .sort_values(ascending=False)
    )

    category_chart = create_chart(
        category_revenue,
        'Category-wise Sales',
        'Revenue (INR)',
        '#f59e0b'
    )
    revenue_chart = create_chart(
        product_revenue,
        'Product-wise Revenue',
        'Revenue (INR)',
        '#8b5cf6'
    )

    products_chart = create_chart(
        top_products,
        'Top Selling Products',
        'Units Sold',
        '#22d3ee'
    )

    daily_chart = create_chart(
        daily_sales,
        'Daily Sales Report',
        'Revenue (INR)',
        '#22c55e'
    )

    return jsonify(
        revenue=total_revenue,
        orders=total_orders,
        average=average_order,
        total_units=total_units,
        chart=revenue_chart,
        products_chart=products_chart,
        daily_chart=daily_chart,
        category_chart=category_chart,
        top_products=[
            {
                'name': str(name),
                'quantity': int(quantity)
            }
            for name, quantity in top_products.items()
        ]
    )


if __name__ == '__main__':
    app.run(port=5001)
