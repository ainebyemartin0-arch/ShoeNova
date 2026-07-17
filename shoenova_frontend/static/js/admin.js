async function initAdminDashboard() {
    const adminContainer = document.querySelector('.admin-container');
    if (!adminContainer) return;
    if (!Auth.isLoggedIn()) { window.location.href = '/login'; return; }

    try {
        const data = await API.getDashboardOverview();
        document.getElementById('total-revenue').textContent = formatCurrency(data.total_revenue);
        document.getElementById('total-orders').textContent = data.total_orders;
        document.getElementById('total-products').textContent = data.total_products;
        document.getElementById('total-customers').textContent = data.total_customers;

        const tbody = document.getElementById('recent-orders-body');
        tbody.innerHTML = '';
        if (data.recent_orders.length === 0) { tbody.innerHTML = '<tr><td colspan="5" style="color: var(--gray-400); text-align: center;">No orders yet.</td></tr>'; } 
        else {
            data.recent_orders.forEach(o => {
                tbody.innerHTML += `<tr><td>#${o.id}</td><td>${o.customer}</td><td>${o.date}</td><td><span class="order-status status-${o.status}">${o.status}</span></td><td>${formatCurrency(o.total_price)}</td></tr>`;
            });
        }

        const chartContainer = document.getElementById('sales-chart');
        chartContainer.innerHTML = '';
        const maxRevenue = Math.max(...data.sales_data.map(d => d.revenue), 1);
        data.sales_data.forEach(day => {
            const barHeight = (day.revenue / maxRevenue) * 100;
            chartContainer.innerHTML += `<div style="flex: 1; text-align: center;"><div style="background-color: var(--gold); height: ${barHeight}%; width: 100%; border-radius: 4px 4px 0 0; margin-bottom: 0.5rem;"></div><small style="color: var(--gray-400);">${day.date}</small></div>`;
        });

        await loadAdminOrders();
        await loadAdminCatalogDropdowns();

    } catch (error) {
        console.error("Admin Dashboard Error:", error);
        if (error.message.includes("403") || error.message.includes("You do not have permission")) { showToast("You do not have admin privileges.", "error"); setTimeout(() => window.location.href = '/', 1500); }
    }
}

async function loadAdminOrders() {
    const tbody = document.getElementById('all-orders-body');
    if (!tbody) return;
    try {
        const data = await API.getAdminOrders();
        const orders = data.results || data;
        tbody.innerHTML = '';
        if (orders.length === 0) { tbody.innerHTML = '<tr><td colspan="5" style="color: var(--gray-400); text-align: center;">No orders yet.</td></tr>'; return; }
        
        orders.forEach(o => {
            const date = new Date(o.created_at).toLocaleDateString();
            tbody.innerHTML += `
                <tr>
                    <td>#${o.id}</td>
                    <td>${o.user}</td>
                    <td>${date}</td>
                    <td>${formatCurrency(o.total_price)}</td>
                    <td>
                        <select class="payment-input" style="padding: 0.3rem; width: 150px;" onchange="updateOrderStatus(${o.id}, this.value)">
                            <option value="PENDING" ${o.status === 'PENDING' ? 'selected' : ''}>Pending</option>
                            <option value="CONFIRMED" ${o.status === 'CONFIRMED' ? 'selected' : ''}>Confirmed</option>
                            <option value="PROCESSING" ${o.status === 'PROCESSING' ? 'selected' : ''}>Processing</option>
                            <option value="SHIPPED" ${o.status === 'SHIPPED' ? 'selected' : ''}>Shipped</option>
                            <option value="DELIVERED" ${o.status === 'DELIVERED' ? 'selected' : ''}>Delivered</option>
                            <option value="CANCELLED" ${o.status === 'CANCELLED' ? 'selected' : ''}>Cancelled</option>
                        </select>
                    </td>
                </tr>`;
        });
    } catch (error) { console.error("Error loading admin orders:", error); }
}

async function updateOrderStatus(id, status) {
    try {
        await API.updateAdminOrder(id, { status: status });
        showToast(`Order #${id} updated to ${status}`, 'success');
    } catch (error) {
        showToast('Error updating order status.', 'error');
    }
}

async function loadAdminCatalogDropdowns() {
    try {
        const catData = await API.getCategories(); const cats = catData.results || catData;
        const brandData = await API.getBrands(); const brands = brandData.results || brandData;
        const catSelect = document.getElementById('prod-cat'); const brandSelect = document.getElementById('prod-brand');
        catSelect.innerHTML = '<option value="">Select Category</option>'; brandSelect.innerHTML = '<option value="">Select Brand</option>';
        cats.forEach(c => catSelect.innerHTML += `<option value="${c.id}">${c.name}</option>`);
        brands.forEach(b => brandSelect.innerHTML += `<option value="${b.id}">${b.name}</option>`);
    } catch (error) { console.error("Error loading dropdowns", error); }
}

async function adminAddCategory() {
    const name = document.getElementById('cat-name').value; if (!name) return;
    try { await API.createCategory({ name }); showToast('Category added!', 'success'); document.getElementById('cat-name').value = ''; await loadAdminCatalogDropdowns(); } catch (e) { showToast('Error: ' + e.message, 'error'); }
}

async function adminAddBrand() {
    const name = document.getElementById('brand-name').value; if (!name) return;
    try { await API.createBrand({ name }); showToast('Brand added!', 'success'); document.getElementById('brand-name').value = ''; await loadAdminCatalogDropdowns(); } catch (e) { showToast('Error: ' + e.message, 'error'); }
}

async function adminAddProduct(e) {
    e.preventDefault();
    const data = {
        name: document.getElementById('prod-name').value, description: document.getElementById('prod-desc').value,
        category: document.getElementById('prod-cat').value, brand: document.getElementById('prod-brand').value,
        gender: document.getElementById('prod-gender').value,
        is_featured: document.getElementById('prod-featured').checked, is_new_arrival: document.getElementById('prod-new').checked
    };
    try { await apiRequest('/products/', 'POST', data); showToast('Product created! Add variants/images in Django Admin.', 'success'); e.target.reset(); } catch (err) { showToast('Error creating product.', 'error'); }
}

document.addEventListener('DOMContentLoaded', initAdminDashboard);
