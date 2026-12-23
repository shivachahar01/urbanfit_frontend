/* Shared API, Auth, Cart, Wishlist, and Formatting Utilities */
const API_BASE = window.URBANFIT_API_BASE || '/api';

const pageNavigation = {
  active: false,
  pendingNavigation: null,
  reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,

  wait(duration) {
    if (this.reducedMotion) return Promise.resolve();
    return new Promise((resolve) => window.setTimeout(resolve, duration));
  },

  getState() {
    const existing =
      history.state && typeof history.state === 'object' && history.state.urbanfit
        ? history.state.urbanfit
        : {};
    const categoryTrack = document.querySelector('.category-strip-track');

    return {
      ...existing,
      scrollY: window.scrollY,
      categoryStripScroll: categoryTrack ? categoryTrack.scrollLeft : undefined
    };
  },

  saveCurrentState() {
    history.replaceState(
      { ...(history.state && typeof history.state === 'object' ? history.state : {}), urbanfit: this.getState() },
      '',
      window.location.href
    );
  },

  pushUrl(url) {
    this.saveCurrentState();
    history.pushState(
      { urbanfit: { scrollY: 0 } },
      '',
      url.href
    );
  },

  restoreState(state) {
    const pageState =
      state && typeof state === 'object' && state.urbanfit ? state.urbanfit : {};

    requestAnimationFrame(() => {
      window.scrollTo({ top: Number(pageState.scrollY) || 0, left: 0, behavior: 'auto' });
      const categoryTrack = document.querySelector('.category-strip-track');
      if (categoryTrack && Number.isFinite(pageState.categoryStripScroll)) {
        categoryTrack.scrollLeft = pageState.categoryStripScroll;
      }
    });
  },

  isSpaLink(link) {
    if (!link || link.target || link.hasAttribute('download')) return false;
    if (link.hasAttribute('data-no-spa')) return false;
    if (link.closest('[data-no-spa]')) return false;
    const href = link.getAttribute('href');
    if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:')) {
      return false;
    }

    const url = new URL(href, window.location.href);
    if (url.origin !== window.location.origin) return false;
    if (url.pathname.startsWith('/admin/')) return false;
    return url.pathname.endsWith('.html') || url.pathname === '/';
  },

  async loadStyles(doc) {
    const pending = [];
    const loaded = new Set(
      Array.from(document.querySelectorAll('link[rel="stylesheet"]')).map(
        (link) => new URL(link.href, window.location.href).href
      )
    );

    doc.querySelectorAll('link[rel="stylesheet"]').forEach((link) => {
      const href = new URL(link.getAttribute('href'), window.location.href).href;
      if (loaded.has(href)) return;

      const newLink = document.createElement('link');
      newLink.rel = 'stylesheet';
      newLink.href = href;
      pending.push(
        new Promise((resolve, reject) => {
          newLink.onload = resolve;
          newLink.onerror = () => reject(new Error(`Could not load stylesheet: ${href}`));
        })
      );
      document.head.appendChild(newLink);
      loaded.add(href);
    });

    await Promise.all(pending);
  },

  async loadScripts(doc) {
    const loaded = new Set(
      Array.from(document.querySelectorAll('script[src]')).map(
        (script) => new URL(script.src, window.location.href).href
      )
    );

    for (const scriptNode of doc.querySelectorAll('script[src]')) {
      const src = new URL(scriptNode.getAttribute('src'), window.location.href).href;
      if (
        loaded.has(src) ||
        src.endsWith('/js/main.js') ||
        src.endsWith('/js/navbar.js')
      ) {
        continue;
      }

      await new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = src;
        script.async = false;
        script.onload = resolve;
        script.onerror = () => reject(new Error(`Could not load page script: ${src}`));
        document.body.appendChild(script);
      });
      loaded.add(src);
    }

    doc.querySelectorAll('script:not([src])').forEach((scriptNode) => {
      const script = document.createElement('script');
      script.textContent = scriptNode.textContent;
      document.body.appendChild(script);
      script.remove();
    });
  },

  syncNavigation(url) {
    const path = url.pathname;
    document.querySelectorAll('.nav-links a, .mobile-bottom-nav a').forEach((link) => {
      const linkUrl = new URL(link.href, window.location.href);
      const active =
        linkUrl.pathname === path ||
        (path === '/' && linkUrl.pathname === '/index.html') ||
        (path === '/index.html' && linkUrl.pathname === '/');
      link.classList.toggle('active', active);
    });
  },

  async navigate(href, options = {}) {
    if (this.active) {
      this.pendingNavigation = { href, options };
      return;
    }

    const url = new URL(href, window.location.href);
    if (
      url.href === window.location.href &&
      !url.hash &&
      options.history !== false
    ) {
      return;
    }

    if (
      url.pathname === window.location.pathname &&
      url.search === window.location.search &&
      url.hash
    ) {
      if (options.history !== false) {
        this.saveCurrentState();
        history.pushState({ urbanfit: { scrollY: 0 } }, '', url.href);
      }
      document.querySelector(url.hash)?.scrollIntoView();
      if (options.history !== false) this.saveCurrentState();
      return;
    }

    this.active = true;
    const main = document.querySelector('main.main-content');
    if (!main) {
      window.location.assign(url.href);
      return;
    }

    main.classList.add('page-leaving');

    try {
      const [response] = await Promise.all([
        fetch(url.href, {
          credentials: 'same-origin',
          headers: { 'X-UrbanFit-Navigation': '1' }
        }),
        this.wait(180)
      ]);

      if (!response.ok) {
        throw new Error(`Page request failed (${response.status})`);
      }

      const html = await response.text();
      const doc = new DOMParser().parseFromString(html, 'text/html');
      const nextMain = doc.querySelector('main.main-content');
      if (!nextMain) throw new Error('Page did not contain a main content region');

      await this.loadStyles(doc);
      main.className = nextMain.className;
      main.innerHTML = nextMain.innerHTML;
      document.title = doc.title;
      await this.loadScripts(doc);

      if (options.history !== false) {
        history.pushState({ urbanfit: { scrollY: 0 } }, '', url.href);
      }
      this.syncNavigation(url);
      document.dispatchEvent(new Event('DOMContentLoaded'));

      main.classList.add('page-entering');
      requestAnimationFrame(() => {
        requestAnimationFrame(() => main.classList.remove('page-entering'));
      });
      this.restoreState(options.state);
    } catch (error) {
      console.error('[UrbanFit navigation]', error);
      window.location.assign(url.href);
    } finally {
      this.active = false;
      if (this.pendingNavigation) {
        const pending = this.pendingNavigation;
        this.pendingNavigation = null;
        this.navigate(pending.href, pending.options);
      }
    }
  },

  init() {
    history.scrollRestoration = 'manual';
    this.saveCurrentState();

    document.addEventListener('click', (event) => {
      const link = event.target.closest('a[href]');
      if (!link || !this.isSpaLink(link)) return;
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
        return;
      }

      event.preventDefault();
      this.navigate(link.href);
    });

    window.addEventListener('popstate', () => {
      this.navigate(window.location.href, {
        history: false,
        state: history.state
      });
    });
  }
};

pageNavigation.init();

const Store = {
  getToken() {
    return localStorage.getItem('urbanfit_token') || '';
  },
  setAuth(user, token) {
    localStorage.setItem('urbanfit_token', token);
    localStorage.setItem('urbanfit_user', JSON.stringify(user));
  },
  clearAuth() {
    localStorage.removeItem('urbanfit_token');
    localStorage.removeItem('urbanfit_user');
  },
  getUser() {
    try {
      const raw = localStorage.getItem('urbanfit_user');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },
  getCart() {
    try {
      return JSON.parse(localStorage.getItem('urbanfit_cart') || '[]');
    } catch {
      return [];
    }
  },
  saveCart(cart) {
    localStorage.setItem('urbanfit_cart', JSON.stringify(cart));
    window.dispatchEvent(new CustomEvent('cart:updated'));
  },
  addToCart(item) {
    const cart = this.getCart();
    const existing = cart.find(
      (c) =>
        c.productId === item.productId &&
        c.size === item.size &&
        c.color === item.color
    );
    if (existing) {
      existing.quantity += item.quantity || 1;
    } else {
      cart.push({
        productId: item.productId,
        name: item.name,
        price: Number(item.price),
        comparePrice: item.comparePrice ? Number(item.comparePrice) : null,
        image: item.image,
        size: item.size || 'M',
        color: item.color || 'Default',
        quantity: item.quantity || 1
      });
    }
    this.saveCart(cart);
    showToast(`Added "${item.name}" to cart`, 'success');
  },
  getWishlist() {
    try {
      return JSON.parse(localStorage.getItem('urbanfit_wishlist') || '[]');
    } catch {
      return [];
    }
  },
  async syncWishlist() {
    if (!this.getToken()) return this.getWishlist();

    try {
      const response = await apiFetch('/auth/wishlist');
      const wishlist = Array.isArray(response.wishlist) ? response.wishlist : [];
      localStorage.setItem('urbanfit_wishlist', JSON.stringify(wishlist));
      window.dispatchEvent(new CustomEvent('wishlist:updated'));
      return wishlist;
    } catch (error) {
      console.error('[UrbanFit wishlist]', error);
      return this.getWishlist();
    }
  },
  toggleWishlist(productId) {
    const list = this.getWishlist();
    const idx = list.indexOf(productId);
    if (idx === -1) {
      list.push(productId);
      showToast('Saved to favorites');
    } else {
      list.splice(idx, 1);
      showToast('Removed from favorites');
    }
    localStorage.setItem('urbanfit_wishlist', JSON.stringify(list));
    window.dispatchEvent(new CustomEvent('wishlist:updated'));

    if (this.getToken()) {
      apiFetch('/auth/wishlist', {
        method: 'PUT',
        body: JSON.stringify({ wishlist: list })
      }).catch((error) => console.error('[UrbanFit wishlist]', error));
    }
    return idx === -1;
  },
  isWishlisted(productId) {
    return this.getWishlist().includes(productId);
  }
};

async function apiFetch(endpoint, options = {}) {
  const token = Store.getToken();
  const isFormData = options.body instanceof FormData;
  const headers = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {})
  };

  let response;
  try {
    response = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers
    });
  } catch (error) {
    throw new Error(
      'The UrbanFit server is unavailable. Please start the backend server on port 5000 and try again.'
    );
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.message || `Request failed (${response.status})`);
  }
  return data;
}

function formatPrice(value) {
  const num = Number(value || 0);
  return `₹${num.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;
}

function formatDateTime(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';

  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true
  }).format(date);
}

function calcDiscount(price, comparePrice) {
  const p = Number(price || 0);
  const c = Number(comparePrice || 0);
  if (!c || c <= p) return 0;
  return Math.round(((c - p) / c) * 100);
}

function showToast(message, type = '') {
  let container = document.querySelector('.toast-container');
  if (!container) {
    container = document.createElement('div');
    container.className = 'toast-container';
    document.body.appendChild(container);
  }
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(() => {
    toast.remove();
  }, 3200);
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderProductCard(product) {
  const wishlisted = Store.isWishlisted(product.id);
  const discount = calcDiscount(product.price, product.comparePrice);
  const badgeText = product.badge || (discount > 0 ? `${discount}% Off` : '');

  return `
    <article class="product-card">
      <div class="product-card-media">
        <a href="/product.html?id=${encodeURIComponent(product.id)}">
          <img src="${escapeHtml(product.image)}" alt="${escapeHtml(product.name)}" loading="lazy" />
        </a>
        ${badgeText ? `<span class="product-badge">${escapeHtml(badgeText)}</span>` : ''}
        <button class="wishlist-btn ${wishlisted ? 'active' : ''}" data-wishlist="${escapeHtml(product.id)}" title="Save item" aria-label="Save item">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="${wishlisted ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2">
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
          </svg>
        </button>
      </div>
      <div class="product-card-body">
        <a href="/product.html?id=${encodeURIComponent(product.id)}" class="product-card-title">${escapeHtml(product.name)}</a>
        <div class="product-card-rating">
          <span class="star">★</span>
          <span>${Number(product.rating || 4.8).toFixed(1)}</span>
          <span>(${product.reviewsCount || 0})</span>
        </div>
        <div class="product-card-footer">
          <div class="price-wrap">
            <span class="price-current">${formatPrice(product.price)}</span>
            ${
              product.comparePrice && Number(product.comparePrice) > Number(product.price)
                ? `<span class="price-compare">${formatPrice(product.comparePrice)}</span>`
                : ''
            }
          </div>
        </div>
      </div>
    </article>
  `;
}

document.addEventListener('click', (e) => {
  const wishBtn = e.target.closest('[data-wishlist]');
  if (!wishBtn) return;
  e.preventDefault();
  const id = wishBtn.getAttribute('data-wishlist');
  const active = Store.toggleWishlist(id);
  wishBtn.classList.toggle('active', active);
  const svg = wishBtn.querySelector('svg');
  if (svg) svg.setAttribute('fill', active ? 'currentColor' : 'none');
});
