/* Shared Navbar & Footer Injector for Storefront Pages */
(function initNavbarAndFooter() {
  const currentPath = window.location.pathname.split('/').pop() || 'index.html';
  const user = Store.getUser();

  const headerMount = document.getElementById('site-header-mount');
  if (headerMount) {
    headerMount.innerHTML = `
      <div class="announcement-bar" id="announcement-bar">
        Free shipping on orders above ₹1,499 • 7-Day Easy Return & Exchange
      </div>
      <header class="site-header">
        <div class="container navbar">
          <a href="/index.html" class="brand-logo">
            <span class="brand-mark">//</span>
            <span>UrbanFit</span>
          </a>

          <nav class="nav-links">
            <a href="/index.html" class="${currentPath === 'index.html' || currentPath === '' ? 'active' : ''}">Home</a>
            <a href="/shop.html" class="${currentPath === 'shop.html' ? 'active' : ''}">Shop</a>
            <a href="/orders.html" class="${currentPath === 'orders.html' ? 'active' : ''}">Orders</a>
            ${
              user
                ? `<a href="/profile.html" class="${currentPath === 'profile.html' ? 'active' : ''}">${escapeHtml(user.name.split(' ')[0])}</a>`
                : `<a href="/login.html" class="${currentPath === 'login.html' ? 'active' : ''}">Sign In</a>`
            }
          </nav>

          <div class="nav-actions">
            ${
              user && user.role === 'admin'
                ? `<a href="/admin/dashboard.html" class="admin-pill hide-mobile">Admin Panel</a>`
                : `<a href="/login.html?admin=1" class="admin-pill hide-mobile">Admin</a>`
            }
            <a href="/wishlist.html" class="icon-btn" aria-label="Wishlist">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
              </svg>
              <span class="cart-badge" id="nav-wishlist-count">0</span>
            </a>
            <a href="/cart.html" class="icon-btn" aria-label="Cart">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/>
              </svg>
              <span class="cart-badge" id="nav-cart-count">0</span>
            </a>
          </div>
        </div>
      </header>
      <nav class="mobile-bottom-nav">
        <a href="/index.html" class="${currentPath === 'index.html' || currentPath === '' ? 'active' : ''}">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>
          <span>Home</span>
        </a>
        <a href="/shop.html" class="${currentPath === 'shop.html' ? 'active' : ''}">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/></svg>
          <span>Shop</span>
        </a>
        <a href="/cart.html" class="${currentPath === 'cart.html' ? 'active' : ''}">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/></svg>
          <span>Cart</span>
        </a>
        <a href="${user ? '/profile.html' : '/login.html'}" class="${currentPath === 'profile.html' || currentPath === 'login.html' ? 'active' : ''}">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
          <span>Profile</span>
        </a>
      </nav>
    `;

    // Load dynamic announcement text from banner API
    apiFetch('/banner')
      .then((banner) => {
        const bar = document.getElementById('announcement-bar');
        if (bar && banner.announcementText) {
          bar.textContent = banner.announcementText;
        }
      })
      .catch(() => {});
  }

  const footerMount = document.getElementById('site-footer-mount');
  if (footerMount) {
    footerMount.innerHTML = `
      <footer class="site-footer">
        <div class="container">
          <div class="footer-grid">
            <div>
              <div class="footer-brand">
                <span class="brand-mark">//</span> UrbanFit
              </div>
              <p class="footer-desc">
                Minimalist everyday essentials, heavyweight hoodies, and tailored studio pieces crafted for comfort and modern fits.
              </p>
            </div>
            <div>
              <div class="footer-heading">Shop</div>
              <ul class="footer-links">
                <li><a href="/shop.html">All Products</a></li>
                <li><a href="/shop.html?category=Hoodies">Hoodies</a></li>
                <li><a href="/shop.html?category=Blazers">Blazers</a></li>
                <li><a href="/shop.html?category=Jackets">Jackets</a></li>
                <li><a href="/shop.html?category=Pants">Pants</a></li>
              </ul>
            </div>
            <div>
              <div class="footer-heading">Customer</div>
              <ul class="footer-links">
                <li><a href="/cart.html">Shopping Cart</a></li>
                <li><a href="/wishlist.html">My Favorites</a></li>
                <li><a href="/orders.html">Track Orders</a></li>
                <li><a href="/profile.html">My Profile</a></li>
                <li><a href="/login.html">Sign In</a></li>
              </ul>
            </div>
            <div>
              <div class="footer-heading">Store Admin</div>
              <ul class="footer-links">
                <li><a href="/admin/dashboard.html">Admin Dashboard</a></li>
                <li><a href="/admin/products.html">Edit Products</a></li>
                <li><a href="/admin/orders.html">Order Notifications</a></li>
              </ul>
            </div>
          </div>
          <div class="footer-bottom">
            <span>© ${new Date().getFullYear()} UrbanFit Studio. All rights reserved.</span>
            <span>7-Day Easy Return & Exchange • Cash on Delivery Available</span>
          </div>
        </div>
      </footer>
    `;
  }

  function updateCartBadge() {
    const badge = document.getElementById('nav-cart-count');
    if (!badge) return;
    const count = Store.getCart().reduce((sum, item) => sum + Number(item.quantity || 1), 0);
    badge.textContent = count;
    badge.style.display = count > 0 ? 'inline-flex' : 'none';
  }

  function updateWishlistBadge() {
    const badge = document.getElementById('nav-wishlist-count');
    if (!badge) return;
    const count = Store.getWishlist().length;
    badge.textContent = count;
    badge.style.display = count > 0 ? 'inline-flex' : 'none';
  }

  updateCartBadge();
  updateWishlistBadge();
  window.addEventListener('cart:updated', updateCartBadge);
  window.addEventListener('wishlist:updated', updateWishlistBadge);
  Store.syncWishlist();
})();
