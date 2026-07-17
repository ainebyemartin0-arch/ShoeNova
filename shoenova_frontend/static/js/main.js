// ===== TOAST NOTIFICATIONS =====
function showToast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    const icon = type === 'success' ? 'fa-check-circle' : 'fa-exclamation-circle';
    toast.innerHTML = `<i class="fas ${icon}"></i> <span>${message}</span>`;
    container.appendChild(toast);
    setTimeout(() => { toast.style.animation = 'slideOut 0.3s ease forwards'; setTimeout(() => toast.remove(), 300); }, 3000);
}

// ===== MOBILE MENU & NEWSLETTER =====
function toggleMobileMenu() { document.getElementById('navLinks').classList.toggle('active'); }

function setupNewsletter() {
    const form = document.getElementById('newsletter-form');
    if (!form) return;
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const emailInput = document.getElementById('newsletter-email');
        try {
            const res = await API.subscribeNewsletter(emailInput.value);
            showToast(res.message, 'success');
            emailInput.value = '';
        } catch (error) {
            showToast('Error subscribing: ' + error.message, 'error');
        }
    });
}

// ===== LIVE SEARCH =====
let searchTimeout;
async function handleSearch(query) {
    const resultsContainer = document.getElementById('search-results');
    if (query.length < 2) { resultsContainer.style.display = 'none'; return; }
    clearTimeout(searchTimeout);
    searchTimeout = setTimeout(async () => {
        try {
            const data = await API.getProducts(`?search=${query}`);
            const products = data.results || data;
            resultsContainer.innerHTML = '';
            if (products.length === 0) { resultsContainer.innerHTML = '<div class="search-result-item"><p>No products found</p></div>'; } 
            else {
                products.slice(0, 5).forEach(p => {
                    const img = p.images && p.images.length > 0 ? p.images[0].image : 'https://via.placeholder.com/40';
                    const price = p.variants && p.variants.length > 0 ? formatCurrency(p.variants[0].sale_price || p.variants[0].price) : 'UGX 0';
                    resultsContainer.innerHTML += `<a href="/product/${p.slug}" class="search-result-item"><img src="${img}" alt="${p.name}"><div><h5>${p.name}</h5><p>${price}</p></div></a>`;
                });
            }
            resultsContainer.style.display = 'block';
        } catch (error) { console.error("Search error:", error); }
    }, 300);
}
document.addEventListener('click', (e) => { if (!e.target.closest('.search-container')) document.getElementById('search-results').style.display = 'none'; });

// ===== HOMEPAGE LOGIC =====
async function loadHomepage() {
    const categoryContainer = document.getElementById('category-cards');
    if (!categoryContainer) return;
    try {
        const catData = await API.getCategories(); const categories = catData.results || catData;
        categoryContainer.innerHTML = '';
        if (categories.length === 0) { categoryContainer.innerHTML = '<p style="color: var(--gray-400);">No categories found.</p>'; } 
        else { categories.slice(0, 4).forEach(cat => { categoryContainer.innerHTML += `<a href="/shop?category__slug=${cat.slug}" class="category-card"><h3>${cat.name}</h3></a>`; }); }
    } catch (error) { categoryContainer.innerHTML = `<p style="color: var(--error);">Error loading categories: ${error.message}</p>`; }

    const featuredContainer = document.getElementById('featured-products');
    try {
        const featData = await API.getProducts('?is_featured=true'); const featured = featData.results || featData;
        featuredContainer.innerHTML = '';
        if (featured.length === 0) { featuredContainer.innerHTML = '<p style="color: var(--gray-400);">No featured products found.</p>'; } 
        else { featured.forEach(p => renderProductCard(p, featuredContainer)); }
    } catch (error) { featuredContainer.innerHTML = `<p style="color: var(--error);">Error loading featured products: ${error.message}</p>`; }

    const newArrivalsContainer = document.getElementById('new-arrivals');
    try {
        const newData = await API.getProducts('?is_new_arrival=true'); const newArrivals = newData.results || newData;
        newArrivalsContainer.innerHTML = '';
        if (newArrivals.length === 0) { newArrivalsContainer.innerHTML = '<p style="color: var(--gray-400);">No new arrivals found.</p>'; } 
        else { newArrivals.forEach(p => renderProductCard(p, newArrivalsContainer)); }
    } catch (error) { newArrivalsContainer.innerHTML = `<p style="color: var(--error);">Error loading new arrivals: ${error.message}</p>`; }
}

function renderProductCard(product, container) {
    const image = (product.images && product.images.length > 0) ? (product.images.find(img => img.is_primary) || product.images[0]) : null;
    const imageUrl = image ? image.image : 'https://via.placeholder.com/250x250?text=No+Image';
    const variant = (product.variants && product.variants.length > 0) ? product.variants[0] : null;
    const price = variant ? (variant.sale_price || variant.price) : 0;
    const variantId = variant ? variant.id : 'null';
    const outOfStock = variant ? variant.stock <= 0 : true;
    
    const card = document.createElement('div');
    card.className = 'product-card';
    card.innerHTML = `
        <a href="/product/${product.slug}"><img src="${imageUrl}" alt="${product.name}" class="product-img" style="background-color: var(--gray-800);"></a>
        <div class="product-info">
            <h3>${product.name}</h3>
            <p class="product-price">${formatCurrency(price)}</p>
            ${outOfStock ? '<p style="color: var(--error); font-size: 0.8rem; font-weight: 700; margin-top: 0.5rem;">OUT OF STOCK</p>' : `<button class="btn btn-primary" style="width: 100%; margin-top: 1rem; padding: 0.5rem;" onclick="Cart.addItem(${variantId})">Add to Cart</button>`}
        </div>`;
    container.appendChild(card);
}

// ===== SHOP PAGE LOGIC =====
async function initShopPage() {
    const shopProducts = document.getElementById('shop-products');
    if (!shopProducts) return;
    try {
        const catData = await API.getCategories(); const brandData = await API.getBrands();
        const categories = catData.results || catData; const brands = brandData.results || brandData;
        const catList = document.getElementById('category-filters'); const brandList = document.getElementById('brand-filters');
        catList.innerHTML = '<li><a href="javascript:void(0)" class="active" data-filter="">All Products</a></li>';
        brandList.innerHTML = '<li><a href="javascript:void(0)" class="active" data-filter="">All Brands</a></li>';
        if(categories) categories.forEach(cat => catList.innerHTML += `<li><a href="javascript:void(0)" data-filter="category__slug=${cat.slug}">${cat.name}</a></li>`);
        if(brands) brands.forEach(brand => brandList.innerHTML += `<li><a href="javascript:void(0)" data-filter="brand__slug=${brand.slug}">${brand.name}</a></li>`);
        document.querySelectorAll('#category-filters a, #brand-filters a').forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault(); const listId = e.target.parentElement.parentElement.id;
                document.querySelectorAll(`#${listId} a`).forEach(a => a.classList.remove('active'));
                e.target.classList.add('active'); loadShopProducts();
            });
        });
        const sortSelect = document.getElementById('sort-by');
        if (sortSelect) sortSelect.addEventListener('change', loadShopProducts);
        await loadShopProducts();
    } catch (error) { shopProducts.innerHTML = `<p style="color: var(--error);">Error loading shop data: ${error.message}</p>`; }
}

async function loadShopProducts() {
    const shopProducts = document.getElementById('shop-products');
    const activeCatEl = document.querySelector('#category-filters a.active');
    const activeBrandEl = document.querySelector('#brand-filters a.active');
    const sortEl = document.getElementById('sort-by');
    const activeCat = activeCatEl ? activeCatEl.dataset.filter : '';
    const activeBrand = activeBrandEl ? activeBrandEl.dataset.filter : '';
    const sortBy = sortEl ? sortEl.value : '';
    const urlParams = new URLSearchParams(window.location.search);
    const genderParam = urlParams.get('gender') ? `gender=${urlParams.get('gender')}&` : '';
    const catParam = urlParams.get('category__slug') ? `category__slug=${urlParams.get('category__slug')}&` : '';
    let query = '?';
    if (activeCat) query += activeCat + '&';
    if (activeBrand) query += activeBrand + '&';
    if (sortBy) query += 'ordering=' + sortBy + '&';
    query += genderParam + catParam;
    try {
        shopProducts.innerHTML = '<p style="color: var(--gray-400);">Loading...</p>';
        const data = await API.getProducts(query);
        const products = data.results || data;
        shopProducts.innerHTML = '';
        if (!products || products.length === 0) { shopProducts.innerHTML = '<p style="color: var(--gray-400);">No products found.</p>'; return; }
        products.forEach(p => renderProductCard(p, shopProducts));
    } catch (error) { shopProducts.innerHTML = `<p style="color: var(--error);">Error loading products: ${error.message}</p>`; }
}

// ===== PRODUCT DETAIL PAGE LOGIC =====
async function initProductDetailPage() {
    const detailContainer = document.getElementById('product-detail');
    if (!detailContainer) return;
    const slug = window.location.pathname.split('/').filter(s => s).pop();
    try {
        const product = await API.getProduct(slug);
        const variant = (product.variants && product.variants.length > 0) ? product.variants[0] : null;
        const price = variant ? (variant.sale_price || variant.price) : 0;
        const primaryImage = (product.images && product.images.length > 0) ? (product.images.find(img => img.is_primary) || product.images[0]) : null;
        const outOfStock = variant ? variant.stock <= 0 : true;
        
        detailContainer.innerHTML = `
            <div class="product-gallery"><img src="${primaryImage ? primaryImage.image : 'https://via.placeholder.com/500x500?text=No+Image'}" alt="${product.name}" class="main-image" id="main-image"><div class="thumbnail-row">${product.images ? product.images.map((img, idx) => `<img src="${img.image}" class="thumbnail ${idx === 0 ? 'active' : ''}" onclick="changeMainImage(this, '${img.image}')">`).join('') : ''}</div></div>
            <div class="product-info-detail">
                <h1>${product.name}</h1>
                <span class="brand">Brand: ${product.brand_name || 'N/A'}</span>
                <div class="price">${formatCurrency(price)}</div>
                <p style="margin-bottom: 2rem; color: var(--gray-400);">${product.description || 'No description available.'}</p>
                ${outOfStock ? '<p style="color: var(--error); font-weight: 700; font-size: 1.2rem; margin-bottom: 1rem;">OUT OF STOCK</p>' : ''}
                <div class="variant-group"><label>Size</label><div class="variant-options">${product.variants ? product.variants.map(v => `<button class="variant-btn" onclick="selectVariant(this, '${v.id}')" data-variant-id="${v.id}">${v.size || 'N/A'}</button>`).join('') : '<p>No variants</p>'}</div></div>
                <div class="variant-group"><label>Color</label><div class="variant-options">${product.variants ? product.variants.map(v => `<button class="variant-btn" onclick="selectVariant(this, '${v.id}')" data-variant-id="${v.id}">${v.color || 'N/A'}</button>`).join('') : ''}</div></div>
                <div class="quantity-selector"><label>Quantity:</label><input type="number" id="quantity" value="1" min="1" ${outOfStock ? 'disabled' : ''}></div>
                <div style="display: flex; gap: 1rem;">
                    <button class="btn btn-primary" style="flex: 1; padding: 1rem;" onclick="addDetailedProductToCart()" ${outOfStock ? 'disabled style="flex: 1; padding: 1rem; opacity: 0.5; cursor: not-allowed;"' : ''}>${outOfStock ? 'Out of Stock' : 'Add to Cart'}</button>
                    <button class="btn btn-outline" style="padding: 1rem;" onclick="toggleWishlist(${product.id})">♥ Wishlist</button>
                </div>
                <div class="review-section"><h3>Customer Reviews</h3><div id="reviews-container">Loading reviews...</div><div class="review-form"><h4>Write a Review</h4><select id="review-rating" style="background: var(--gray-900); color: var(--white); border: 1px solid var(--gray-700); padding: 0.5rem; margin: 1rem 0; border-radius: 4px;"><option value="5">5 Stars</option><option value="4">4 Stars</option><option value="3">3 Stars</option><option value="2">2 Stars</option><option value="1">1 Star</option></select><textarea id="review-comment" rows="4" placeholder="Share your thoughts..."></textarea><button class="btn btn-primary" onclick="submitReview(${product.id})">Submit Review</button></div></div>
            </div>`;
        if (variant && !outOfStock) selectVariant(document.querySelector('.variant-btn'), variant.id);
        await loadReviews(product.id);
    } catch (error) { detailContainer.innerHTML = `<p style="color: var(--error);">Product not found: ${error.message}</p>`; }
}

let selectedVariantId = null;
function changeMainImage(elem, newSrc) { document.getElementById('main-image').src = newSrc; document.querySelectorAll('.thumbnail').forEach(t => t.classList.remove('active')); elem.classList.add('active'); }
function selectVariant(elem, variantId) { selectedVariantId = variantId; document.querySelectorAll('.variant-btn').forEach(btn => { if (btn.dataset.variantId === String(variantId)) btn.classList.add('active'); else btn.classList.remove('active'); }); }
function addDetailedProductToCart() { const qty = parseInt(document.getElementById('quantity').value) || 1; if (selectedVariantId) Cart.addItem(selectedVariantId, qty); else showToast('Please select a size/color first.', 'error'); }

// ===== WISHLIST LOGIC =====
async function initWishlistPage() {
    const wishlistContainer = document.getElementById('wishlist-products');
    if (!wishlistContainer) return;
    if (!Auth.isLoggedIn()) { window.location.href = '/login'; return; }
    try {
        const data = await API.getWishlist(); const wishlist = data.results || data; wishlistContainer.innerHTML = '';
        if (!wishlist || wishlist.length === 0) { wishlistContainer.innerHTML = '<p style="color: var(--gray-400);">Your wishlist is empty.</p>'; return; }
        wishlist.forEach(item => renderProductCard(item.product, wishlistContainer));
    } catch (error) { wishlistContainer.innerHTML = `<p style="color: var(--error);">Error loading wishlist: ${error.message}</p>`; }
}
async function toggleWishlist(productId) {
    if (!Auth.isLoggedIn()) { showToast('Please login to use the wishlist.', 'error'); setTimeout(() => window.location.href = '/login', 1500); return; }
    try { const response = await API.toggleWishlist(productId); if (response === null) showToast('Removed from wishlist!', 'success'); else showToast('Added to wishlist!', 'success'); } catch (error) { showToast('Error updating wishlist: ' + error.message, 'error'); }
}

// ===== REVIEW LOGIC =====
async function loadReviews(productId) {
    const container = document.getElementById('reviews-container');
    try {
        const data = await API.getReviews(productId); const reviews = data.results || data; container.innerHTML = '';
        if (!reviews || reviews.length === 0) { container.innerHTML = '<p style="color: var(--gray-400);">No reviews yet. Be the first!</p>'; return; }
        reviews.forEach(review => { container.innerHTML += `<div class="review-card"><div class="review-header"><strong>${review.user.first_name || review.user.email}</strong><span class="review-rating">${'★'.repeat(review.rating)}${'☆'.repeat(5 - review.rating)}</span></div><p style="color: var(--gray-300);">${review.comment}</p></div>`; });
    } catch (error) { container.innerHTML = `<p style="color: var(--error);">Error loading reviews: ${error.message}</p>`; }
}
async function submitReview(productId) {
    if (!Auth.isLoggedIn()) { showToast('Please login to write a review.', 'error'); setTimeout(() => window.location.href = '/login', 1500); return; }
    const rating = document.getElementById('review-rating').value; const comment = document.getElementById('review-comment').value;
    if (!comment) { showToast('Please write a comment.', 'error'); return; }
    try { await API.addReview(productId, { rating, comment }); showToast('Review submitted!', 'success'); await loadReviews(productId); document.getElementById('review-comment').value = ''; } catch (error) { showToast('Error submitting review: ' + error.message, 'error'); }
}

// ===== ACCOUNT DASHBOARD LOGIC =====
function switchTab(tabName, event) {
    event.preventDefault();
    document.querySelectorAll('.tab-content').forEach(tab => tab.style.display = 'none');
    document.getElementById(`tab-${tabName}`).style.display = 'block';
    document.querySelectorAll('.account-sidebar a').forEach(a => a.classList.remove('active'));
    event.currentTarget.classList.add('active');
}

async function initAccountPage() {
    const ordersContainer = document.getElementById('orders-container');
    if (!ordersContainer) return;
    if (!Auth.isLoggedIn()) { window.location.href = '/login'; return; }
    try {
        const data = await API.getOrders(); const orders = data.results || data || []; ordersContainer.innerHTML = '';
        if (!orders || orders.length === 0) { ordersContainer.innerHTML = '<p style="color: var(--gray-400);">You have no orders yet.</p>'; return; }
        orders.forEach(order => {
            const date = new Date(order.created_at).toLocaleDateString();
            const itemsHtml = order.items && order.items.length > 0 ? order.items.map(item => `<p>${item.quantity} x Product Variant #${item.variant}</p>`).join('') : '<p>No items</p>';
            const canCancel = order.status === 'PENDING' || order.status === 'CONFIRMED';
            ordersContainer.innerHTML += `<div class="order-card"><div class="order-header"><div><strong>Order #${order.id}</strong><br><small style="color: var(--gray-400);">${date}</small></div><div style="text-align: right;"><span class="order-status status-${order.status}">${order.status}</span><br><small style="color: var(--gold); margin-top: 5px; display: block;">${order.payment_method.replace(/_/g, " ")}</small></div></div><div style="display: flex; justify-content: space-between; align-items: center;"><div>${itemsHtml}</div><h3 style="color: var(--gold);">${formatCurrency(order.total_price)}</h3></div>${canCancel ? `<button class="btn btn-outline" style="margin-top: 1rem; color: var(--error); border-color: var(--error);" onclick="cancelOrder(${order.id})">Cancel Order</button>` : ''}</div>`;
        });
    } catch (error) { ordersContainer.innerHTML = `<p style="color: var(--error);">Error loading orders: ${error.message}</p>`; }

    try {
        const user = await API.getProfile();
        document.getElementById('profile-first-name').value = user.first_name || '';
        document.getElementById('profile-last-name').value = user.last_name || '';
        document.getElementById('profile-phone').value = user.phone_number || '';
        document.getElementById('profile-email').value = user.email || '';
    } catch (error) { console.error("Error loading profile:", error); }
    await loadAccountAddresses();
}

async function loadAccountAddresses() {
    const container = document.getElementById('addresses-container');
    if (!container) return;
    try {
        const data = await API.getAddresses(); const addresses = data.results || data; container.innerHTML = '';
        if (addresses.length === 0) { container.innerHTML = '<p style="color: var(--gray-400);">No saved addresses.</p>'; return; }
        addresses.forEach(addr => {
            container.innerHTML += `<div class="address-card" style="cursor: default; margin-bottom: 1rem; display: flex; justify-content: space-between; align-items: center;"><div><p>${addr.street}, ${addr.city}</p><p>${addr.state}, ${addr.country}</p></div><button class="btn btn-outline" style="padding: 0.5rem; color: var(--error); border-color: var(--error);" onclick="deleteAddress(${addr.id})">Delete</button></div>`;
        });
    } catch (error) { container.innerHTML = `<p style="color: var(--error);">Error loading addresses: ${error.message}</p>`; }
}

async function updateProfile(e) {
    e.preventDefault();
    const data = { first_name: document.getElementById('profile-first-name').value, last_name: document.getElementById('profile-last-name').value, phone_number: document.getElementById('profile-phone').value };
    try { await API.updateProfile(data); showToast('Profile updated successfully!', 'success'); } catch (error) { showToast('Error updating profile: ' + error.message, 'error'); }
}

async function deleteAddress(id) {
    if (!confirm('Delete this address?')) return;
    try { await API.deleteAddress(id); showToast('Address deleted.', 'success'); await loadAccountAddresses(); } catch (error) { showToast('Error deleting address.', 'error'); }
}

async function changePassword(e) {
    e.preventDefault();
    const old_password = document.getElementById('old-password').value; const new_password = document.getElementById('new-password').value; const confirm_password = document.getElementById('confirm-password').value;
    if (new_password !== confirm_password) { showToast('New passwords do not match.', 'error'); return; }
    try { await API.changePassword({ old_password, new_password }); showToast('Password changed successfully!', 'success'); document.querySelector('#tab-security form').reset(); } catch (error) { showToast('Error changing password: ' + error.message, 'error'); }
}

async function cancelOrder(id) {
    if (!confirm('Are you sure you want to cancel this order?')) return;
    try { await API.cancelOrder(id); showToast('Order cancelled successfully!', 'success'); await initAccountPage(); await Notifications.fetchNotifications(); } catch (error) { showToast('Error cancelling order: ' + error.message, 'error'); }
}

function logoutUser() { Auth.logout(); }

document.addEventListener('DOMContentLoaded', () => { setupNewsletter(); loadHomepage(); initShopPage(); initProductDetailPage(); initAccountPage(); initWishlistPage(); });
