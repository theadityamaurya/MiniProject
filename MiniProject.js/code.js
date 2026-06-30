const state = {
    cart: JSON.parse(localStorage.getItem('lumina_cart')) || [],
    products: [],
    currentProduct: null
};

function saveCart() {
    localStorage.setItem('lumina_cart', JSON.stringify(state.cart));
    updateCartBadge();
}

function updateCartBadge() {
    const badge = document.getElementById('cart-badge');
    const totalItems = state.cart.reduce((sum, item) => sum + item.quantity, 0);
    badge.textContent = totalItems;
}

function addToCart(product) {
    const existingItem = state.cart.find(item => item.id === product.id);
    if (existingItem) {
        existingItem.quantity += 1;
    } else {
        state.cart.push({ ...product, quantity: 1 });
    }
    saveCart();
    
    // Simple visual feedback
    const btn = document.getElementById('add-to-cart-btn');
    if (btn) {
        const originalText = btn.innerHTML;
        btn.innerHTML = '<i data-lucide="check"></i> Added to Cart';
        btn.style.background = '#10b981'; // Green
        lucide.createIcons();
        setTimeout(() => {
            btn.innerHTML = originalText;
            btn.style.background = 'var(--accent)';
            lucide.createIcons();
        }, 2000);
    }
}

function updateQuantity(productId, delta) {
    const item = state.cart.find(item => item.id === productId);
    if (item) {
        item.quantity += delta;
        if (item.quantity <= 0) {
            state.cart = state.cart.filter(i => i.id !== productId);
        }
        saveCart();
        renderCart();
    }
}

function removeFromCart(productId) {
    state.cart = state.cart.filter(i => i.id !== productId);
    saveCart();
    renderCart();
}


// --- API Calls ---
async function fetchProducts() {
    try {
        const response = await fetch('https://dummyjson.com/products?limit=194');
        const data = await response.json();
        state.products = data.products;
        return data.products;
    } catch (error) {
        console.error('Error fetching products:', error);
        return [];
    }
}

async function fetchProduct(id) {
    try {
        const response = await fetch(`https://dummyjson.com/products/${id}`);
        const data = await response.json();
        state.currentProduct = data;
        return data;
    } catch (error) {
        console.error('Error fetching product:', error);
        return null;
    }
}


// --- Rendering ---
const appContainer = document.getElementById('app');

function showLoader() {
    appContainer.innerHTML = `
        <div class="loader-container">
            <div class="loader"></div>
        </div>
    `;
}

async function renderListing() {
    showLoader();
    const products = state.products.length ? state.products : await fetchProducts();
    
    let html = `
        <h1 class="page-title">Featured Products</h1>
        <div class="product-grid">
    `;

    products.forEach(p => {
        html += `
            <div class="product-card" onclick="router.navigate('product', ${p.id})">
                <div class="product-img-wrapper">
                    <img src="${p.thumbnail}" alt="${p.title}" loading="lazy">
                </div>
                <div class="product-info">
                    <span class="product-brand">${p.brand || 'Lumina'}</span>
                    <h3 class="product-title">${p.title}</h3>
                    <div class="product-price">$${p.price.toFixed(2)}</div>
                </div>
            </div>
        `;
    });

    html += `</div>`;
    appContainer.innerHTML = html;
    lucide.createIcons();
}

async function renderProduct(id) {
    showLoader();
    const p = await fetchProduct(id);
    
    if (!p) {
        appContainer.innerHTML = `<h2>Product not found</h2><button class="btn" onclick="router.navigate('home')">Go Back</button>`;
        return;
    }

    const html = `
        <a href="#" class="back-btn" onclick="router.navigate('home'); return false;">
            <i data-lucide="arrow-left"></i> Back to products
        </a>
        
        <div class="product-details">
            <div class="details-image">
                <img src="${p.images[0] || p.thumbnail}" alt="${p.title}">
            </div>
            
            <div class="details-info">
                <h1>${p.title}</h1>
                <div class="rating-badge">
                    <i data-lucide="star" class="fill-current"></i>
                    ${p.rating}
                </div>
                
                <div class="details-price">$${p.price.toFixed(2)}</div>
                <p class="details-description">${p.description}</p>
                
                <button id="add-to-cart-btn" class="btn" onclick="addToCart(state.currentProduct)">
                    <i data-lucide="shopping-bag"></i>
                    Add to Cart
                </button>
            </div>
        </div>
    `;

    appContainer.innerHTML = html;
    lucide.createIcons();
}

function renderCart() {
    let html = `<h1 class="page-title">Shopping Cart</h1>`;

    if (state.cart.length === 0) {
        html += `
            <div class="empty-state">
                <i data-lucide="shopping-cart"></i>
                <h2>Your cart is empty</h2>
                <p style="margin: 1rem 0 2rem;">Looks like you haven't added anything yet.</p>
                <button class="btn" onclick="router.navigate('home')" style="max-width: 200px; margin: 0 auto;">Start Shopping</button>
            </div>
        `;
        appContainer.innerHTML = html;
        lucide.createIcons();
        return;
    }

    let subtotal = 0;
    
    html += `<div class="cart-layout"><div class="cart-items">`;
    
    state.cart.forEach(item => {
        const itemTotal = item.price * item.quantity;
        subtotal += itemTotal;
        
        html += `
            <div class="cart-item">
                <div class="cart-item-img">
                    <img src="${item.thumbnail}" alt="${item.title}">
                </div>
                <div class="cart-item-details">
                    <div class="cart-item-title">${item.title}</div>
                    <div class="cart-item-price">$${item.price.toFixed(2)}</div>
                </div>
                <div class="cart-item-actions">
                    <div class="quantity-ctrl">
                        <button class="quantity-btn" onclick="updateQuantity(${item.id}, -1)">
                            <i data-lucide="minus" width="16" height="16"></i>
                        </button>
                        <span class="quantity-display">${item.quantity}</span>
                        <button class="quantity-btn" onclick="updateQuantity(${item.id}, 1)">
                            <i data-lucide="plus" width="16" height="16"></i>
                        </button>
                    </div>
                    <button class="remove-btn" onclick="removeFromCart(${item.id})">
                        <i data-lucide="trash-2" width="20" height="20"></i>
                    </button>
                </div>
            </div>
        `;
    });

    html += `</div>`; // End cart-items

    // Bill Summary
    const tax = subtotal * 0.08; // 8% tax
    const total = subtotal + tax;

    html += `
        <div class="bill-summary">
            <h3>Order Summary</h3>
            <div style="margin-top: 1.5rem;">
                <div class="summary-row">
                    <span>Subtotal</span>
                    <span>$${subtotal.toFixed(2)}</span>
                </div>
                <div class="summary-row">
                    <span>Estimated Tax (8%)</span>
                    <span>$${tax.toFixed(2)}</span>
                </div>
                <div class="summary-row">
                    <span>Shipping</span>
                    <span>Free</span>
                </div>
                <div class="summary-total">
                    <span>Total</span>
                    <span>$${total.toFixed(2)}</span>
                </div>
            </div>
            <button class="btn" style="margin-top: 2rem;">Proceed to Checkout</button>
        </div>
    `;

    html += `</div>`; // End cart-layout

    appContainer.innerHTML = html;
    lucide.createIcons();
}


// --- Router ---
const router = {
    navigate: function(route, param = null) {
        window.scrollTo(0, 0); // Reset scroll position
        if (route === 'home') {
            renderListing();
        } else if (route === 'product' && param) {
            renderProduct(param);
        } else if (route === 'cart') {
            renderCart();
        } else {
            renderListing(); // default
        }
    }
};

// --- Initialization ---
document.addEventListener('DOMContentLoaded', () => {
    updateCartBadge();
    lucide.createIcons();
    router.navigate('home');
});