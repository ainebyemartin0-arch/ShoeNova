const API_BASE_URL = 'http://127.0.0.1:8000/api/v1';

function getAuthToken() { return localStorage.getItem('access_token'); }

async function apiRequest(endpoint, method = 'GET', body = null) {
    const headers = { 'Content-Type': 'application/json' };
    const token = getAuthToken();
    if (token) { headers['Authorization'] = `Bearer ${token}`; }
    const config = { method, headers, credentials: 'include' };
    if (body) config.body = JSON.stringify(body);

    try {
        const response = await fetch(`${API_BASE_URL}${endpoint}`, config);
        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.detail || errorData.error || JSON.stringify(errorData));
        }
        if (response.status === 204) return null;
        return await response.json();
    } catch (error) {
        console.error('API Error:', error);
        throw error;
    }
}

const API = {
    getProducts: (filters = '') => apiRequest(`/products/${filters}`),
    getProduct: (slug) => apiRequest(`/products/${slug}/`),
    getCategories: () => apiRequest(`/categories/`),
    getBrands: () => apiRequest(`/brands/`),
    createCategory: (data) => apiRequest('/categories/', 'POST', data),
    createBrand: (data) => apiRequest('/brands/', 'POST', data),

    login: (email, password) => apiRequest('/auth/login/', 'POST', { email, password }),
    register: (userData) => apiRequest('/auth/register/', 'POST', userData),
    logout: (refreshToken) => apiRequest('/auth/logout/', 'POST', { refresh: refreshToken }),
    getProfile: () => apiRequest('/auth/profile/'),
    updateProfile: (data) => apiRequest('/auth/profile/', 'PATCH', data),
    changePassword: (data) => apiRequest('/auth/change-password/', 'POST', data),
    subscribeNewsletter: (email) => apiRequest('/auth/newsletter/', 'POST', { email }),

    getCart: () => apiRequest('/cart/'),
    addToCart: (variantId, quantity = 1) => apiRequest('/cart/', 'POST', { variant_id: variantId, quantity }),
    removeCartItem: (itemId) => apiRequest(`/cart/items/${itemId}/remove/`, 'DELETE'),

    checkout: (addressId, paymentMethod) => apiRequest('/checkout/', 'POST', { address_id: addressId, payment_method: paymentMethod }),
    getOrders: () => apiRequest('/orders/'),
    cancelOrder: (id) => apiRequest(`/orders/${id}/cancel/`, 'POST'),
    getAddresses: () => apiRequest('/addresses/'),
    createAddress: (data) => apiRequest('/addresses/', 'POST', data),
    deleteAddress: (id) => apiRequest(`/addresses/${id}/`, 'DELETE'),

    getWishlist: () => apiRequest('/wishlist/'),
    toggleWishlist: (productId) => apiRequest('/wishlist/', 'POST', { product: productId }),
    removeWishlist: (productId) => apiRequest(`/wishlist/${productId}/remove/`, 'DELETE'),

    getReviews: (productId) => apiRequest(`/products/${productId}/reviews/`),
    addReview: (productId, data) => apiRequest(`/products/${productId}/reviews/`, 'POST', data),

    getDashboardOverview: () => apiRequest('/admin/overview/'),
    getAdminOrders: () => apiRequest('/admin/orders/'),
    updateAdminOrder: (id, data) => apiRequest(`/admin/orders/${id}/update/`, 'PATCH', data),
    
    getNotifications: () => apiRequest('/notifications/'),
    markNotificationRead: (id) => apiRequest(`/notifications/${id}/read/`, 'PATCH', { is_read: true }),
};

// ===== LOCALIZATION HELPERS =====
function formatCurrency(amount) {
    if (amount === null || amount === undefined || isNaN(amount) || amount === 'N/A') return 'UGX 0';
    const num = Math.round(parseFloat(amount));
    return 'UGX ' + num.toLocaleString('en-US');
}
