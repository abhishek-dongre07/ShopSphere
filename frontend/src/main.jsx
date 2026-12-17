import React, { useState, useEffect, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import 'bootstrap/dist/css/bootstrap.min.css';
import './style.css';

const productImage = (name) => {
    return '/products/' +
        name.toLowerCase()
            .trim()
            .replace(/[^a-z0-9]+/g, '-') + '.jpg';
};

function App() {
    const [products, P] = useState([]);
    const [cart, C] = useState({});
    const [query, Q] = useState('');
    const [cat, K] = useState('All');
    const [token, T] = useState('');
    const [staff, S] = useState(false);
    const [user, U] = useState('');
    const [pass, W] = useState('');
    const [msg, M] = useState('');
    const [page, V] = useState('shop');
    const [orders, O] = useState([]);
    const [stats, A] = useState(null);

    const [selectedId, setSelectedId] = useState(null);
    const [quantity, setQuantity] = useState(1);
    const [buying, setBuying] = useState(false);
    const purchaseLock = useRef(false);

    const selected = products.find(p => p.id === selectedId);

    // Django REST API
    const api = async (path, body) => {
        let r = await fetch(
            'http://127.0.0.1:8000/api/' + path + '/',
            {
                method: body ? 'POST' : 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    ...(token ? {
                        Authorization: 'Token ' + token
                    } : {})
                },
                ...(body ? {
                    body: JSON.stringify(body)
                } : {})
            }
        );

        let d = await r.json();

        if (!r.ok) {
            throw Error(
                d.error || d.detail || 'Request failed'
            );
        }

        return d;
    };

    // Load Products
    const load = () =>
        api('products')
            .then(P)
            .catch(e => M(e.message));

    useEffect(() => {
        load();

        let i = setInterval(load, 5000);

        return () => clearInterval(i);
    }, []);

    const act = fn => async () => {
        try {
            await fn();
            M('');
        } catch (e) {
            M(e.message);
        }
    };

    // Login and Registration
    const auth = mode => act(async () => {
        let d = await api(mode, {
            username: user,
            password: pass
        });

        T(d.token);
        S(d.staff);
        W('');
    });

    // Cart Total
    const total = products.reduce(
        (s, p) => s + Number(p.price) * (cart[p.id] || 0),
        0
    );

    // Buy Now
    const showDetails = (product) => {
        setSelectedId(product.id);
        setQuantity(1);
        M('');
        V('details');
        window.scrollTo(0, 0);
    };

    const buyNow = (product, amount = 1) => {
        setQuantity(amount);
        setSelectedId(product.id);
        M('');
        V('checkout');
        window.scrollTo(0, 0);
    };

    // Confirm Order
    const confirmOrder = async (items, clearCart = false) => {
        if (!token || purchaseLock.current) return;

        purchaseLock.current = true;
        setBuying(true);
        M('');

        try {
            await api('orders', { items });

            if (clearCart) {
                C({});
            }

            setSelectedId(null);
            V('orders');
            load();

            try {
                O(await api('orders'));
            } catch {
                M('Order placed. Open Orders to refresh.');
            }

        } catch (e) {
            M(e.message);
        } finally {
            purchaseLock.current = false;
            setBuying(false);
        }
    };

    return (
        <>
            {/* Navbar */}

            <nav className="navbar navbar-dark bg-dark px-4">

                <span className="navbar-brand fw-bold">
                    ShopSphere
                </span>

                <div className="d-flex gap-2 flex-wrap">

                    <button
                        className="btn btn-outline-light"
                        disabled={buying}
                        onClick={() => V('shop')}
                    >
                        Shop
                    </button>

                    <button
                        className="btn btn-outline-light"
                        disabled={buying}
                        onClick={() => V('cart')}
                    >
                        Cart ({
                            Object.values(cart)
                                .reduce((a, b) => a + b, 0)
                        })
                    </button>

                    {token && (
                        <button
                            className="btn btn-outline-light"
                            disabled={buying}
                            onClick={act(async () => {
                                O(await api('orders'));
                                V('orders');
                            })}
                        >
                            Orders
                        </button>
                    )}

                    {staff && (
                        <button
                            className="btn btn-success"
                            disabled={buying}
                            onClick={act(async () => {

                                let data = await api('sales');

                                let r = await fetch(
                                    'http://127.0.0.1:5001/analytics',
                                    {
                                        method: 'POST',
                                        headers: {
                                            'Content-Type': 'application/json'
                                        },
                                        body: JSON.stringify(data)
                                    }
                                );

                                if (!r.ok) {
                                    throw Error('Analytics unavailable');
                                }

                                A(await r.json());
                                V('analytics');
                            })}
                        >
                            Analytics
                        </button>
                    )}

                </div>
            </nav>

            <main className="container py-4">

                {/* Login and Register */}

                {!token ? (
                    <div className="d-flex gap-2 flex-wrap mb-3">

                        <input
                            placeholder="Username"
                            value={user}
                            onChange={e => U(e.target.value)}
                        />

                        <input
                            type="password"
                            placeholder="Password"
                            value={pass}
                            onChange={e => W(e.target.value)}
                        />

                        <button
                            className="btn btn-primary"
                            onClick={auth('login')}
                        >
                            Login
                        </button>

                        <button
                            className="btn btn-outline-light"
                            onClick={auth('register')}
                        >
                            Register
                        </button>

                    </div>
                ) : (
                    <button
                        className="btn btn-sm btn-outline-light mb-3"
                        disabled={buying}
                        onClick={() => {
                            T('');
                            S(false);
                            V('shop');
                            A(null);
                            O([]);
                            setSelectedId(null);
                            M('');
                        }}
                    >
                        Logout
                    </button>
                )}

                {msg && (
                    <div className="alert alert-warning">
                        {msg}
                    </div>
                )}

                {/* Shopping Page */}

                {page === 'shop' && (
                    <>

                        <section className="hero">

                            <h1>
                                Find your next favourite.
                            </h1>

                            <p>
                                Discover products across categories.
                            </p>

                        </section>

                        {/* Search and Category Filter */}

                        <div className="d-flex gap-2 my-4">

                            <input
                                className="form-control"
                                placeholder="Search products"
                                value={query}
                                onChange={e => Q(e.target.value)}
                            />

                            <select
                                className="form-select w-auto"
                                value={cat}
                                onChange={e => K(e.target.value)}
                            >
                                {[
                                    'All',
                                    ...new Set(
                                        products.map(p => p.category)
                                    )
                                ].map(c => (
                                    <option key={c}>{c}</option>
                                ))}
                            </select>

                        </div>

                        {/* Product Cards */}

                        <div className="row g-3">

                            {products.filter(p =>
                                (cat === 'All' || p.category === cat) &&
                                p.name.toLowerCase()
                                    .includes(query.toLowerCase())
                            ).map(p => (

                                <div
                                    className="col-sm-6 col-lg-3"
                                    key={p.id}
                                >

                                    <div className="card h-100 p-3">

                                        <div className="product-icon" role="button" tabIndex={0} onClick={() => showDetails(p)} onKeyDown={e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); showDetails(p); } }} style={{cursor: "pointer"}}>

                                            <img
                                                src={productImage(p.name)}
                                                alt={p.name}
                                                className="product-photo"
                                                loading="lazy"
                                                onError={e => {
                                                    e.currentTarget.style.display = 'none';
                                                    e.currentTarget.nextElementSibling.style.display = 'block';
                                                }}
                                            />

                                            <span style={{ display: 'none' }}>
                                                {p.icon}
                                            </span>

                                        </div>

                                        <small>
                                            {p.category}
                                        </small>

                                        <h5><button className="btn btn-link text-info p-0 text-start" onClick={() => showDetails(p)}>{p.name}</button></h5>

                                        <div className="mb-3">

    {p.discount_percentage > 0 && (
        <span className="badge bg-danger mb-2">
            {p.discount_percentage}% OFF
        </span>
    )}

    <div className="d-flex align-items-center gap-2">

        <h5 className="text-info mb-0">
            ₹{Number(p.price).toFixed(2)}
        </h5>

        {p.discount_percentage > 0 && (
            <del className="text-secondary">
                ₹{Number(p.original_price).toFixed(2)}
            </del>
        )}

    </div>

    {p.discount_percentage > 0 && (
        <small className="text-success">
            You Save ₹{(
                Number(p.original_price) - Number(p.price)
            ).toFixed(2)}
        </small>
    )}

    <p className="mt-2 mb-0">
        {p.stock} available
    </p>

</div>

                                        {/* Add to Cart */}

                                        <button
                                            className="btn btn-success mt-auto"
                                            disabled={
                                                (cart[p.id] || 0) >= p.stock
                                            }
                                            onClick={() =>
                                                C(previous => ({
                                                    ...previous,
                                                    [p.id]: (previous[p.id] || 0) + 1
                                                }))
                                            }
                                        >
                                            Add to cart
                                        </button>

                                        {/* Buy Now Button */}

                                        <button
                                            className="btn btn-primary mt-2"
                                            disabled={p.stock <= 0 || buying}
                                            onClick={() => buyNow(p)}
                                        >
                                            {p.stock > 0
                                                ? 'Buy Now'
                                                : 'Out of stock'}
                                        </button>

                                    </div>
                                </div>
                            ))}

                        </div>
                    </>
                )}

                {/* Product Details Page */}
                {page === 'details' && (
                    <section className="card p-4">
                        <button className="btn btn-outline-light align-self-start mb-3" onClick={() => V('shop')}>Back to Shop</button>
                        {selected ? (
                            <div className="row g-4">
                                <div className="col-md-5">
                                    <img src={productImage(selected.name)} alt={selected.name}
                                        style={{width: '100%', height: 340, objectFit: 'contain', background: 'white', borderRadius: 12}}
                                        onError={e => { e.currentTarget.style.display = 'none'; e.currentTarget.nextElementSibling.style.display = 'block'; }} />
                                    <span style={{display: 'none', fontSize: 80}}>{selected.icon}</span>
                                </div>
                                <div className="col-md-7">
                                    <small>{selected.category}</small>
                                    <h2>{selected.name}</h2>
                                    <p>{selected.description || 'Description not available.'}</p>
                                    {selected.discount_percentage > 0 && <span className="badge bg-danger mb-2">{selected.discount_percentage}% OFF</span>}
                                    <h3 className="text-info">₹{Number(selected.price).toFixed(2)}</h3>
                                    {selected.discount_percentage > 0 && <p><del>₹{Number(selected.original_price).toFixed(2)}</del> · You Save ₹{(Number(selected.original_price) - Number(selected.price)).toFixed(2)} per item</p>}
                                    <p>{selected.stock} available</p>
                                    <div className="d-flex align-items-center gap-3 mb-3">
                                        <span>Quantity</span>
                                        <button className="btn btn-outline-light" disabled={quantity <= 1} onClick={() => setQuantity(q => q - 1)}>−</button>
                                        <strong>{quantity}</strong>
                                        <button className="btn btn-outline-light" disabled={quantity >= selected.stock} onClick={() => setQuantity(q => q + 1)}>+</button>
                                    </div>
                                    <h4>Total ₹{(Number(selected.price) * quantity).toFixed(2)}</h4>
                                    <div className="d-flex gap-2 flex-wrap mt-3">
                                        <button className="btn btn-success" disabled={quantity + (cart[selected.id] || 0) > selected.stock}
                                            onClick={() => { C(previous => ({...previous, [selected.id]: (previous[selected.id] || 0) + quantity})); M('Added to cart.'); }}>Add to Cart</button>
                                        <button className="btn btn-primary" disabled={quantity > selected.stock || buying} onClick={() => buyNow(selected, quantity)}>Buy Now</button>
                                    </div>
                                    {quantity > selected.stock && <p className="mt-2">Selected quantity exceeds available stock.</p>}
                                </div>
                            </div>
                        ) : <p>Product unavailable.</p>}
                    </section>
                )}

                {/* Buy Now Checkout Page */}

                {page === 'checkout' && (

                    <section className="card p-4">

                        <h2>Buy Now - Checkout</h2>

                        {selected ? (
                            <>

                                <img
                                    src={productImage(selected.name)}
                                    alt={selected.name}
                                    style={{
                                        width: 200,
                                        height: 200,
                                        objectFit: 'contain'
                                    }}
                                />

                                <h4 className="mt-3">
                                    {selected.name}
                                </h4>

                                <p>
                                    Category: {selected.category}
                                </p>

                                <p>Quantity: {quantity}</p>

                                <p>
                                    Available Stock: {selected.stock}
                                </p>

                                <h3>
                                    Total ₹{(Number(selected.price) * quantity).toFixed(2)}
                                </h3>

                                {!token && (
                                    <p>
                                        Please login above to continue.
                                    </p>
                                )}

                                {selected.stock < quantity && (
                                    <p>Insufficient stock for selected quantity.</p>
                                )}

                                <p>
                                    Demo order only. No real payment.
                                </p>

                                <button
                                    className="btn btn-success mb-2"
                                    disabled={
                                        !token ||
                                        selected.stock < quantity ||
                                        buying
                                    }
                                    onClick={() =>
                                        confirmOrder([
                                            {
                                                id: String(selected.id),
                                                quantity: quantity
                                            }
                                        ])
                                    }
                                >
                                    {buying
                                        ? 'Placing order...'
                                        : 'Confirm demo order'}
                                </button>

                            </>
                        ) : (
                            <p>Product unavailable.</p>
                        )}

                        <button
                            className="btn btn-outline-light"
                            disabled={buying}
                            onClick={() => {
                                setSelectedId(null);
                                M('');
                                V('shop');
                            }}
                        >
                            Back to Shop
                        </button>

                    </section>
                )}

                {/* Shopping Cart */}

                {page === 'cart' && (
                    <>

                        <h2>Shopping cart</h2>

                        {products.filter(p => cart[p.id]).map(p => (

                            <div
                                className="card p-3 mb-2"
                                key={p.id}
                            >

                                {p.name} — ₹{p.price} × {cart[p.id]}

                                <div className="mt-2">

                                    <button
                                        className="btn btn-sm btn-outline-light"
                                        disabled={buying}
                                        onClick={() =>
                                            C(previous => ({
                                                ...previous,
                                                [p.id]: Math.max(
                                                    0,
                                                    previous[p.id] - 1
                                                )
                                            }))
                                        }
                                    >
                                        −
                                    </button>

                                    {' '}

                                    <button
                                        className="btn btn-sm btn-outline-light"
                                        disabled={
                                            cart[p.id] >= p.stock || buying
                                        }
                                        onClick={() =>
                                            C(previous => ({
                                                ...previous,
                                                [p.id]: previous[p.id] + 1
                                            }))
                                        }
                                    >
                                        +
                                    </button>

                                </div>
                            </div>
                        ))}

                        <h3>
                            Total ₹{total.toFixed(2)}
                        </h3>

                        <button
                            className="btn btn-success"
                            disabled={!token || !total || buying}
                            onClick={() =>
                                confirmOrder(
                                    Object.entries(cart)
                                        .filter(([id, q]) => q > 0)
                                        .map(([id, quantity]) => ({
                                            id,
                                            quantity
                                        })),
                                    true
                                )
                            }
                        >
                            {buying
                                ? 'Placing order...'
                                : 'Place demo order'}
                        </button>

                        {!token && (
                            <p>Login to checkout.</p>
                        )}

                    </>
                )}

                {/* Orders Page */}

                {page === 'orders' && (
                    <>

                        <h2>Your orders</h2>

                        {orders.map(o => (
                            <div
                                className="card p-3 mb-2"
                                key={o.id}
                            >
                                Order #{o.id} — ₹{o.total} — {o.status}
                            </div>
                        ))}

                    </>
                )}

                {/* Sales Analytics */}
{page === 'analytics' && staff && stats && (
    <section>
        <h2 className="mb-4">Sales Analytics Dashboard</h2>

        <div className="row g-3 mb-4">
            {[
                ['Total Revenue', Number(stats.revenue).toLocaleString('en-IN', {style:'currency', currency:'INR'})],
                ['Total Orders', stats.orders],
                ['Average Order', Number(stats.average).toLocaleString('en-IN', {style:'currency', currency:'INR'})],
                ['Total Products', products.length],
                ['Total Units Sold', stats.total_units ?? 'N/A'],
                ['Low Stock Products', products.filter(p => p.stock <= 5).length]
            ].map(([name, value]) => (
                <div className="col-6 col-lg-4" key={name}>
                    <div className="card p-4 h-100">
                        <small>{name}</small>
                        <h3 className="text-info mt-2">{value}</h3>
                    </div>
                </div>
            ))}
        </div>

        <div className="row g-4">
            {[
                ['Product-wise Revenue', stats.chart],
                ['Top Selling Products', stats.products_chart],
                ['Daily Sales Report', stats.daily_chart],
['Category-wise Sales', stats.category_chart]
            ].map(([name, chart]) => (
                <div className="col-lg-6" key={name}>
                    <div className="card p-3 h-100">
                        <h5>{name}</h5>
                        {chart ? (
                            <img
                                className="img-fluid rounded mt-2"
                                src={'data:image/png;base64,' + chart}
                                alt={name}
                            />
                        ) : <p>Chart unavailable</p>}
                    </div>
                </div>
            ))}

            <div className="col-lg-6">
                <div className="card p-3 h-100">
                    <h5>Top Selling Products</h5>
                    <table className="table table-dark mt-3">
                        <thead>
                            <tr>
                                <th>Product</th>
                                <th>Units Sold</th>
                            </tr>
                        </thead>
                        <tbody>
                            {(stats.top_products || []).map(p => (
                                <tr key={p.name}>
                                    <td>{p.name}</td>
                                    <td>{p.quantity}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>

        <div className="card p-4 mt-4">
            <h4>Low Stock Products</h4>
            <p>Products with 5 or fewer units available.</p>

            {products.filter(p => p.stock <= 5).length === 0 ? (
                <p className="text-success">All products have sufficient stock.</p>
            ) : (
                <table className="table table-dark">
                    <thead>
                        <tr>
                            <th>Product</th>
                            <th>Category</th>
                            <th>Stock</th>
                        </tr>
                    </thead>
                    <tbody>
                        {products.filter(p => p.stock <= 5).map(p => (
                            <tr key={p.id}>
                                <td>{p.name}</td>
                                <td>{p.category}</td>
                                <td className="text-danger">{p.stock}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            )}
        </div>

        <a className="btn btn-primary mt-4"
           href="http://127.0.0.1:8000/admin/">
            Manage Inventory and Orders
        </a>
    </section>
)}

</main>

{/* Professional Footer */}
<footer className="shop-footer">
    <div className="container">
        <div className="row g-4">

            <div className="col-lg-3 col-md-6">
                <h3 className="footer-brand">ShopSphere</h3>
                <p>
                    Your one-stop destination for smart shopping,
                    quality products and an amazing shopping experience.
                </p>
                <p>Shop Smart. Live Better.</p>
            </div>

            <div className="col-lg-3 col-md-6">
                <h5>Quick Links</h5>

                <button onClick={() => {
                    V('shop');
                    window.scrollTo(0, 0);
                }}>Shop Products</button>

                <button onClick={() => {
                    V('cart');
                    window.scrollTo(0, 0);
                }}>My Cart</button>

                <button onClick={() => {
                    V('orders');
                    window.scrollTo(0, 0);
                }}>My Orders</button>
            </div>

            <div className="col-lg-3 col-md-6">
                <h5>Customer Support</h5>
                <p>Shopping Assistance</p>
                <p>Order Information</p>
                <p>Product Information</p>
                <small>Educational demo store</small>
            </div>

            <div className="col-lg-3 col-md-6">
                <h5>Connect With Developer</h5>

                <a href="https://github.com/abhishek-dongre07"
                   target="_blank"
                   rel="noopener noreferrer">
                    GitHub
                </a>

                <a href="https://linkedin.com/in/abhi-dongre07"
                   target="_blank"
                   rel="noopener noreferrer">
                    LinkedIn
                </a>

                <p className="mt-3">
                    Full Stack Development & Sales Analytics
                </p>
            </div>

        </div>

        <hr />

        <div className="footer-bottom">
            <p>
                © {new Date().getFullYear()} ShopSphere.
                All Rights Reserved.
            </p>

            <p>
                Designed & Developed by
                <span> Abhishek Dongre</span>
            </p>
        </div>
    </div>
</footer>

        </>
    );
}

createRoot(document.getElementById('root')).render(<App />);
