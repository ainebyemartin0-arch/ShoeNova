const Cart = {
    updateCount: async () => {
        if (!Auth.isLoggedIn()) return;
        try {
            const cartData = await API.getCart();
            const count = cartData.items ? cartData.items.length : 0;
            const cartCountElement = document.querySelector('.nav-icons .fa-shopping-bag')?.parentElement.querySelector('.cart-count');
            if (cartCountElement) {
                cartCountElement.textContent = count;
                cartCountElement.style.display = count > 0 ? 'flex' : 'none';
            }
        } catch (error) { console.error("Error fetching cart", error); }
    },

    addItem: async (variantId, quantity = 1) => {
        if (!Auth.isLoggedIn()) { showToast('Please login to add items to your cart.', 'error'); setTimeout(() => window.location.href = '/login', 1500); return; }
        try {
            await API.addToCart(variantId, quantity);
            await Cart.updateCount();
            showToast('Item added to cart!', 'success');
        } catch (error) { showToast('Error adding to cart: ' + error.message, 'error'); }
    },

    loadCartPage: async () => {
        const itemsContainer = document.getElementById('cart-items-container');
        const summaryContainer = document.getElementById('cart-summary-container');
        if (!itemsContainer) return;
        if (!Auth.isLoggedIn()) { window.location.href = '/login'; return; }
        try {
            const cart = await API.getCart();
            itemsContainer.innerHTML = '';
            if (cart.items.length === 0) {
                itemsContainer.innerHTML = '<p style="color: var(--gray-400);">Your cart is empty.</p>';
                summaryContainer.innerHTML = '';
                return;
            }
            cart.items.forEach(item => {
                itemsContainer.innerHTML += `
                    <div class="cart-item">
                        <img src="${item.image}" alt="${item.product_name}">
                        <div class="cart-item-details"><h4>${item.product_name}</h4><p>Size: ${item.variant.size} | Color: ${item.variant.color}</p><p>Qty: ${item.quantity}</p></div>
                        <div class="cart-item-price">${formatCurrency(item.total_price)}</div>
                        <button class="cart-item-remove" onclick="Cart.removeItem(${item.id})"><i class="fas fa-trash"></i></button>
                    </div>`;
            });
            summaryContainer.innerHTML = `
                <h3>Order Summary</h3>
                <div class="summary-row"><span>Subtotal</span><span>${formatCurrency(cart.total_price)}</span></div>
                <div class="summary-row"><span>Shipping</span><span>Free</span></div>
                <div class="summary-row summary-total"><span>Total</span><span>${formatCurrency(cart.total_price)}</span></div>
                <a href="/checkout" class="btn btn-primary" style="width: 100%; margin-top: 1rem; text-align: center;">Proceed to Checkout</a>`;
        } catch (error) { itemsContainer.innerHTML = '<p style="color: var(--error);">Error loading cart.</p>'; }
    },

    removeItem: async (itemId) => {
        try {
            await API.removeCartItem(itemId);
            await Cart.loadCartPage();
            await Cart.updateCount();
            showToast('Item removed from cart.', 'success');
        } catch (error) { showToast('Error removing item.', 'error'); }
    }
};

// ===== CHECKOUT LOGIC =====
let selectedAddressId = null;
let selectedPaymentMethod = 'MTN_MOMO';

function selectPaymentMethod(method, elem) {
    selectedPaymentMethod = method;
    document.querySelectorAll('.payment-method-card').forEach(c => c.classList.remove('active'));
    elem.classList.add('active');

    document.getElementById('momo-input').style.display = (method === 'MTN_MOMO' || method === 'AIRTEL_MONEY') ? 'block' : 'none';
    document.getElementById('cod-input').style.display = (method === 'COD') ? 'block' : 'none';

    if (method === 'MTN_MOMO') document.getElementById('momo-phone').placeholder = "MTN Number (e.g. 0772...)";
    if (method === 'AIRTEL_MONEY') document.getElementById('momo-phone').placeholder = "Airtel Number (e.g. 0701...)";
}

async function initCheckoutPage() {
    const addressList = document.getElementById('address-list');
    const summaryContainer = document.getElementById('checkout-summary');
    if (!addressList) return;
    if (!Auth.isLoggedIn()) { window.location.href = '/login'; return; }

    try {
        const addrData = await API.getAddresses();
        const addresses = addrData.results || addrData;
        addressList.innerHTML = '';
        if (addresses.length === 0) {
            addressList.innerHTML = '<p style="color: var(--gray-400);">No addresses found. Add one below.</p>';
        } else {
            addresses.forEach(addr => {
                addressList.innerHTML += `
                    <div class="address-card" id="addr-${addr.id}" onclick="selectAddress(${addr.id})">
                        <p>${addr.street}, ${addr.city}</p><p>${addr.state}, ${addr.country}</p>
                    </div>`;
            });
            selectAddress(addresses[0].id);
        }

        const cart = await API.getCart();
        summaryContainer.innerHTML = `
            <div class="summary-row"><span>Items</span><span>${cart.items.length}</span></div>
            <div class="summary-row summary-total"><span>Total</span><span>${formatCurrency(cart.total_price)}</span></div>`;

    } catch (error) { console.error("Checkout init error", error); }
}

function selectAddress(id) {
    selectedAddressId = id;
    document.querySelectorAll('.address-card').forEach(card => card.classList.remove('active'));
    const el = document.getElementById(`addr-${id}`);
    if (el) el.classList.add('active');
}

async function addNewAddress(e) {
    e.preventDefault();
    const data = {
        street: document.getElementById('street').value || document.getElementById('addr-street').value,
        city: document.getElementById('city').value || document.getElementById('addr-city').value,
        state: document.getElementById('state').value || document.getElementById('addr-state').value,
        zip_code: document.getElementById('zip_code').value || document.getElementById('addr-zip').value,
        country: document.getElementById('country').value || document.getElementById('addr-country').value
    };
    try { 
        await API.createAddress(data); 
        showToast('Address added successfully!', 'success'); 
        const form = e.target;
        form.reset(); 
        await initCheckoutPage(); 
        await loadAccountAddresses(); 
    } catch (error) { showToast('Error saving address: ' + error.message, 'error'); }
}

async function placeOrder() {
    if (!selectedAddressId) { showToast('Please select or add an address.', 'error'); return; }

    if (selectedPaymentMethod === 'MTN_MOMO' || selectedPaymentMethod === 'AIRTEL_MONEY') {
        const phone = document.getElementById('momo-phone').value;
        if (!phone || phone.replace(/\D/g, '').length < 10) {
            showToast('Please enter a valid phone number.', 'error');
            return;
        }
        showToast('Sending payment request to your phone...', 'success');
    }

    try {
        await new Promise(resolve => setTimeout(resolve, 1500));
        const order = await API.checkout(selectedAddressId, selectedPaymentMethod);
        showToast('Payment Successful! Order placed.', 'success');
        await Cart.updateCount();
        await Notifications.fetchNotifications(); 
        setTimeout(() => window.location.href = '/account', 1500);
    } catch (error) {
        showToast('Error placing order: ' + error.message, 'error');
    }
}

// ===== NOTIFICATIONS LOGIC =====
const Notifications = {
    fetchNotifications: async () => {
        if (!Auth.isLoggedIn()) return;
        try {
            const data = await API.getNotifications();
            const notifs = data.results || data;
            const unreadCount = notifs.filter(n => !n.is_read).length;
            const notifCountEl = document.getElementById('notif-count');
            if (notifCountEl) {
                notifCountEl.textContent = unreadCount;
                notifCountEl.style.display = unreadCount > 0 ? 'flex' : 'none';
            }
            const notifList = document.getElementById('notif-list');
            if (notifList) {
                if (notifs.length === 0) {
                    notifList.innerHTML = '<p style="color: var(--gray-400); text-align: center; padding: 1rem;">No notifications</p>';
                } else {
                    notifList.innerHTML = '';
                    notifs.slice(0, 5).forEach(notif => {
                        notifList.innerHTML += `<div class="notif-item ${!notif.is_read ? 'unread' : ''}" onclick="Notifications.markRead(${notif.id})"><h5>${notif.title}</h5><p>${notif.message}</p></div>`;
                    });
                }
            }
        } catch (error) { console.error("Error fetching notifications:", error); }
    },
    markRead: async (id) => {
        try { await API.markNotificationRead(id); await Notifications.fetchNotifications(); } 
        catch (error) { console.error("Error marking notification read:", error); }
    }
};

function toggleNotificationDropdown(e) {
    e.preventDefault();
    const dropdown = document.getElementById('notif-dropdown');
    if (dropdown) { dropdown.style.display = dropdown.style.display === 'none' ? 'block' : 'none'; }
}

document.addEventListener('DOMContentLoaded', () => {
    Cart.updateCount();
    Cart.loadCartPage();
    initCheckoutPage();
    Notifications.fetchNotifications();
});
