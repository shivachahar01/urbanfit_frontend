/* Admin Shell, Live Order Notification Corner, Product CRUD & Banner Editor */
(function initAdmin() {
  const user = Store.getUser();
  const token = Store.getToken();

  if (!token || !user || user.role !== 'admin') {
    window.location.href = '/login.html?admin=1';
    return;
  }

  const page = document.body.getAttribute('data-admin-page') || 'dashboard';
  const pageTitles = {
    dashboard: 'Admin Dashboard',
    products: 'Manage Products',
    'add-product': 'Add New Product',
    'edit-product': 'Edit Product',
    orders: 'All Orders',
    customers: 'Customers'
  };

  const sidebarMount = document.getElementById('admin-sidebar-mount');
  if (sidebarMount) {
    sidebarMount.innerHTML = `
      <aside class="admin-sidebar">
        <div class="admin-brand">
          <span class="brand-mark" style="background:#fff; color:#1d2b44;">//</span>
          <span>UrbanFit Admin</span>
        </div>
        <nav class="admin-nav">
          <a href="/admin/dashboard.html" class="${page === 'dashboard' ? 'active' : ''}">Dashboard &amp; Banner</a>
          <a href="/admin/products.html" class="${page === 'products' ? 'active' : ''}">Products</a>
          <a href="/admin/add-product.html" class="${page === 'add-product' ? 'active' : ''}">+ Add Product</a>
          <a href="/admin/orders.html" class="${page === 'orders' ? 'active' : ''}">Orders</a>
          <a href="/admin/customers.html" class="${page === 'customers' ? 'active' : ''}">Customers</a>
          <a href="/index.html" target="_blank">View Storefront ↗</a>
          <a href="#" id="admin-logout-link" style="color:#ffd2d2;">Sign Out</a>
        </nav>
      </aside>
    `;

    document.getElementById('admin-logout-link').addEventListener('click', (e) => {
      e.preventDefault();
      Store.clearAuth();
      window.location.href = '/login.html?admin=1';
    });
  }

  const topbarMount = document.getElementById('admin-topbar-mount');
  if (topbarMount) {
    topbarMount.innerHTML = `
      <header class="admin-topbar">
        <h1>${pageTitles[page] || 'Admin'}</h1>
        <div class="admin-topbar-actions">
          <div class="notif-corner-wrap">
            <button type="button" class="notif-bell-btn" id="notif-bell-btn">
              <span>🔔 Order Alerts</span>
              <span class="notif-count-badge zero" id="notif-unread-badge">0</span>
            </button>
            <div class="notif-drawer" id="notif-drawer">
              <div class="notif-drawer-header">
                <strong style="font-size:14px;">Order Notification Corner</strong>
                <button type="button" class="btn btn-outline btn-sm" id="mark-all-read-btn">Mark all read</button>
              </div>
              <div class="notif-drawer-list" id="notif-drawer-list">
                <div style="padding:20px; text-align:center; color:var(--ink-muted); font-size:13px;">Loading notifications...</div>
              </div>
            </div>
          </div>
        </div>
      </header>
    `;

    const bellBtn = document.getElementById('notif-bell-btn');
    const drawer = document.getElementById('notif-drawer');
    bellBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      drawer.classList.toggle('open');
    });

    document.addEventListener('click', (e) => {
      if (!e.target.closest('.notif-corner-wrap')) {
        drawer.classList.remove('open');
      }
    });

    document.getElementById('mark-all-read-btn').addEventListener('click', async () => {
      await apiFetch('/orders/notifications/read-all', { method: 'PUT' });
      loadNotifications();
      showToast('All order notifications marked as read');
    });
  }

  function renderNotificationCard(n) {
    const itemsHtml = (n.items || [])
      .map(
        (i) =>
          `<div>• ${i.quantity}x <strong>${escapeHtml(i.name)}</strong> (${escapeHtml(i.size)}, ${escapeHtml(i.color)}) — ${formatPrice(i.price * i.quantity)}</div>`
      )
      .join('');

    return `
      <div class="notif-card ${n.read ? '' : 'unread'}" data-notif-id="${escapeHtml(n.id)}">
        <div class="notif-card-top">
          <span>Order ${escapeHtml(n.orderId)}</span>
          <span>${formatPrice(n.total)}</span>
        </div>
        <div class="notif-meta">
          <div><strong>Customer:</strong> ${escapeHtml(n.customerName)} (${escapeHtml(n.customerPhone || 'N/A')})</div>
          ${n.customerEmail ? `<div><strong>Email:</strong> ${escapeHtml(n.customerEmail)}</div>` : ''}
          <div><strong>Address:</strong> ${escapeHtml(n.shippingAddress || 'N/A')}</div>
          <div><strong>Payment:</strong> ${escapeHtml(n.paymentMethod || 'COD')} • <strong>Status:</strong> ${escapeHtml(n.status)}</div>
          <div style="margin-top:4px; color:var(--ink);">${itemsHtml || escapeHtml(n.itemsSummary)}</div>
        </div>
        <div class="notif-actions">
          <span style="font-size:11px; color:var(--ink-muted);">${new Date(n.createdAt).toLocaleString()}</span>
          <div style="display:flex; gap:8px;">
            ${
              n.read
                ? '<span style="font-size:11px; color:var(--ink-muted);">Read</span>'
                : `<button type="button" class="btn btn-outline btn-sm" data-mark-read="${escapeHtml(n.id)}">Mark Read</button>`
            }
          </div>
        </div>
      </div>
    `;
  }

  async function loadNotifications() {
    try {
      const { notifications, unreadCount } = await apiFetch('/orders/notifications/all');
      const badge = document.getElementById('notif-unread-badge');
      const drawerList = document.getElementById('notif-drawer-list');
      const dashboardFeed = document.getElementById('dashboard-notif-corner');

      if (badge) {
        badge.textContent = unreadCount;
        badge.classList.toggle('zero', unreadCount === 0);
      }

      const html = notifications.length
        ? notifications.map(renderNotificationCard).join('')
        : '<div style="padding:24px; text-align:center; color:var(--ink-muted); font-size:13px;">No order notifications yet.</div>';

      if (drawerList) drawerList.innerHTML = html;
      if (dashboardFeed) dashboardFeed.innerHTML = html;
    } catch (err) {
      console.error('Notification load error:', err.message);
    }
  }

  document.addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-mark-read]');
    if (!btn) return;
    const id = btn.getAttribute('data-mark-read');
    try {
      await apiFetch(`/orders/notifications/${encodeURIComponent(id)}/read`, { method: 'PUT' });
      loadNotifications();
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  // Real-time SSE stream for instant new order notifications
  function connectNotificationStream() {
    try {
      const es = new EventSource(
        `${API_BASE}/orders/notifications/stream?token=${encodeURIComponent(token)}`
      );
      es.onmessage = (event) => {
        const data = JSON.parse(event.data);
        if (data.type === 'ORDER_UPDATED') {
          showToast(`Order ${data.orderId} is now ${data.status}`, 'success');
          loadNotifications();
          if (typeof window.refreshAdminPage === 'function') {
            window.refreshAdminPage();
          }
        } else if (data.type === 'NEW_ORDER') {
          showToast(`New Order ${data.orderId} from ${data.customerName} (${formatPrice(data.total)})`, 'success');
          loadNotifications();
          if (typeof window.refreshAdminPage === 'function') {
            window.refreshAdminPage();
          }
        }
      };
    } catch (error) {
      console.error('[UrbanFit admin notifications]', error);
    }
  }

  loadNotifications();
  connectNotificationStream();
  setInterval(loadNotifications, 15000);

  window.AdminShared = { loadNotifications, renderNotificationCard };
})();

/* Helper: upload image file to /api/products/upload/image */
async function uploadAdminImage(file, type = 'product') {
  const formData = new FormData();
  formData.append('image', file);
  const res = await apiFetch(`/products/upload/image?type=${encodeURIComponent(type)}`, {
    method: 'POST',
    body: formData
  });
  return res.url;
}
