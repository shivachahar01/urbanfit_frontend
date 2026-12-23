document.addEventListener('DOMContentLoaded', async () => {
  const container = document.getElementById('product-detail-mount');
  if (!container) return;
  const relatedGrid = document.getElementById('related-products-grid');
  const params = new URLSearchParams(window.location.search);
  const productId = params.get('id');

  try {
    const allProducts = await apiFetch('/products');
    const product = productId
      ? allProducts.find((p) => p.id === productId) || allProducts[0]
      : allProducts[0];

    if (!product) {
      container.innerHTML = '<div class="empty-state"><h3>Product not found</h3></div>';
      return;
    }

    document.title = `${product.name} — UrbanFit`;

    const gallery = product.images && product.images.length ? product.images : [product.image];
    const sizes = product.sizes && product.sizes.length ? product.sizes : ['S', 'M', 'L', 'XL'];
    const outOfStock = product.outOfStockSizes || [];
    const colors =
      product.colors && product.colors.length
        ? product.colors
        : [{ name: 'Default', hex: '#D8CFC2' }];

    let selectedSize = sizes.find((s) => !outOfStock.includes(s)) || sizes[0];
    let selectedColor = colors[0].name;
    const discount = calcDiscount(product.price, product.comparePrice);
    const wishlisted = Store.isWishlisted(product.id);

    container.innerHTML = `
      <div class="breadcrumb">
        <a href="/index.html">Home</a> <span>/</span>
        <a href="/shop.html?category=${encodeURIComponent(product.category)}">${escapeHtml(product.category)}</a>
        <span>/</span>
        <span>${escapeHtml(product.name)}</span>
      </div>

      <div class="product-detail-card">
        <div class="product-gallery">
          <div class="product-main-image">
            <img id="main-product-img" src="${escapeHtml(gallery[0])}" alt="${escapeHtml(product.name)}" />
            ${
              gallery.length > 1
                ? `
                  <button type="button" class="product-gallery-arrow previous" data-gallery-direction="-1" aria-label="Previous product image">‹</button>
                  <button type="button" class="product-gallery-arrow next" data-gallery-direction="1" aria-label="Next product image">›</button>
                  <span class="product-gallery-count" id="product-gallery-count">1 / ${gallery.length}</span>
                `
                : ''
            }
          </div>
        </div>

        <div class="product-info">
          <div class="product-title-block">
            <h1>${escapeHtml(product.name)}</h1>
            <div class="product-price-row">
              <span class="product-price-main">${formatPrice(product.price)}</span>
              ${
                product.comparePrice && Number(product.comparePrice) > Number(product.price)
                  ? `<span class="product-price-compare">${formatPrice(product.comparePrice)}</span>`
                  : ''
              }
              ${discount > 0 ? `<span class="discount-pill">Save ${discount}%</span>` : ''}
            </div>
            <p class="delivery-urgency">
              Order within <strong id="delivery-countdown">06:20:42</strong> to get next day delivery
            </p>
          </div>

          <div class="variant-section">
            <span class="variant-label">Select Size and Colour</span>
            <div class="size-pills" id="size-pills">
              ${sizes
                .map((size) => {
                  const disabled = outOfStock.includes(size);
                  const active = size === selectedSize;
                  return `<button type="button" class="size-pill ${active ? 'active' : ''}" data-size="${escapeHtml(size)}" ${
                    disabled ? 'disabled' : ''
                  }>${escapeHtml(size)}</button>`;
                })
                .join('')}
            </div>

            <div class="color-swatches" id="color-swatches">
              ${colors
                .map(
                  (c, idx) => `
                  <button type="button" class="color-swatch-item ${idx === 0 ? 'active' : ''}" data-color="${escapeHtml(c.name)}">
                    <span class="color-dot" style="background-color: ${escapeHtml(c.hex || '#CCC')}"></span>
                    <span class="color-name">${escapeHtml(c.name)}</span>
                  </button>
                `
                )
                .join('')}
            </div>
          </div>

          <div class="product-cta-row">
            <button type="button" class="add-to-cart-btn" id="add-to-cart-btn">Add to Cart</button>
            <button type="button" class="wishlist-circle-btn ${wishlisted ? 'active' : ''}" data-wishlist="${escapeHtml(product.id)}" aria-label="Save to wishlist">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="${wishlisted ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2">
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
              </svg>
            </button>
          </div>

          <div class="accordion-list">
            <div class="accordion-card">
              <button type="button" class="accordion-trigger">
                <span class="accordion-trigger-left">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M9 15l6-6"/><circle cx="9.5" cy="9.5" r=".5"/><circle cx="14.5" cy="14.5" r=".5"/></svg>
                  Offers Available
                </span>
                <span class="accordion-chevron">⌄</span>
              </button>
              <div class="accordion-body">
                <ul class="offers-list">
                  ${(product.offers && product.offers.length
                    ? product.offers
                    : ['Cash on Delivery available', '7-Day Easy Return & Exchange']
                  )
                    .map((o) => `<li>${escapeHtml(o)}</li>`)
                    .join('')}
                </ul>
              </div>
            </div>

            <div class="accordion-card open">
              <button type="button" class="accordion-trigger">
                <span class="accordion-trigger-left">Product Details</span>
                <span class="accordion-chevron">⌄</span>
              </button>
              <div class="accordion-body">
                <p>${escapeHtml(product.description)}</p>
                <div class="spec-grid">
                  <div class="spec-block">
                    <strong>Fit:</strong>
                    <span>${escapeHtml(product.fit || 'Regular relaxed fit.')}</span>
                  </div>
                  <div class="spec-block">
                    <strong>Fabric:</strong>
                    <span>${escapeHtml(product.fabric || '100% Organic Cotton')}</span>
                  </div>
                </div>
                <div class="care-block">
                  <strong>Care:</strong>
                  <span>${escapeHtml(product.care || 'Gentle machine wash cold, line dry.')}</span>
                </div>
              </div>
            </div>

            <div class="accordion-card open">
              <button type="button" class="accordion-trigger">
                <span class="accordion-trigger-left">Delivery &amp; Return Details</span>
                <span class="accordion-chevron">⌄</span>
              </button>
              <div class="accordion-body">
                <div class="delivery-row">
                  <span>📍</span>
                  <span>Deliver to: <strong>Home</strong> (2-4 business days)</span>
                </div>
                <div class="delivery-row">
                  <span>↺</span>
                  <span>Return: <strong>7-Day Return and Exchange</strong></span>
                </div>
                <div class="delivery-row">
                  <span>💵</span>
                  <span><strong>Cash on Delivery</strong> available</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;

    let galleryIndex = 0;
    const mainImage = document.getElementById('main-product-img');
    const galleryCount = document.getElementById('product-gallery-count');

    function showGalleryImage(index) {
      galleryIndex = (index + gallery.length) % gallery.length;
      mainImage.src = gallery[galleryIndex];
      if (galleryCount) {
        galleryCount.textContent = `${galleryIndex + 1} / ${gallery.length}`;
      }
    }

    container.querySelectorAll('[data-gallery-direction]').forEach((button) => {
      button.addEventListener('click', () => {
        showGalleryImage(galleryIndex + Number(button.dataset.galleryDirection));
      });
    });

    // Size selection
    container.querySelectorAll('.size-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        container.querySelectorAll('.size-pill').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        selectedSize = btn.getAttribute('data-size');
      });
    });

    // Color selection
    container.querySelectorAll('.color-swatch-item').forEach((btn) => {
      btn.addEventListener('click', () => {
        container.querySelectorAll('.color-swatch-item').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        selectedColor = btn.getAttribute('data-color');
      });
    });

    // Accordion toggle
    container.querySelectorAll('.accordion-trigger').forEach((trigger) => {
      trigger.addEventListener('click', () => {
        trigger.closest('.accordion-card').classList.toggle('open');
      });
    });

    // Add to Cart
    document.getElementById('add-to-cart-btn').addEventListener('click', () => {
      Store.addToCart({
        productId: product.id,
        name: product.name,
        price: product.price,
        comparePrice: product.comparePrice,
        image: product.image,
        size: selectedSize,
        color: selectedColor,
        quantity: 1
      });
    });

    // Live countdown timer
    let secondsLeft = 6 * 3600 + 20 * 60 + 42;
    const countdownEl = document.getElementById('delivery-countdown');
    setInterval(() => {
      if (secondsLeft > 0) secondsLeft--;
      const h = String(Math.floor(secondsLeft / 3600)).padStart(2, '0');
      const m = String(Math.floor((secondsLeft % 3600) / 60)).padStart(2, '0');
      const s = String(secondsLeft % 60).padStart(2, '0');
      if (countdownEl) countdownEl.textContent = `${h}:${m}:${s}`;
    }, 1000);

    // Related products
    if (relatedGrid) {
      const related = allProducts.filter((p) => p.id !== product.id).slice(0, 4);
      relatedGrid.innerHTML = related.map(renderProductCard).join('');
    }
  } catch (err) {
    container.innerHTML = `<div class="empty-state"><h3>Unable to load product</h3><p>${escapeHtml(err.message)}</p></div>`;
  }
});
