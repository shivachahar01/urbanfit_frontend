document.addEventListener('DOMContentLoaded', async () => {
  const mount = document.getElementById('wishlist-mount');
  const countLabel = document.getElementById('wishlist-count');
  if (!mount || !countLabel) return;

  let products = [];

  function render() {
    const wishlist = Store.getWishlist();
    const favorites = products.filter((product) => wishlist.includes(product.id));
    countLabel.textContent = `${favorites.length} favorite${favorites.length === 1 ? '' : 's'}`;

    if (!favorites.length) {
      mount.innerHTML = `
        <div class="wishlist-empty">
          <h2>No favourites yet!</h2>
          <p>Explore our collection and save your favourite styles.</p>
          <a href="/shop.html" class="btn btn-primary">Explore Products</a>
        </div>
      `;
      return;
    }

    mount.innerHTML = `
      <div class="wishlist-grid">
        ${favorites.map((product) => {
          return `
            <article class="wishlist-card">
              <div class="wishlist-card-media">
                <a href="/product.html?id=${encodeURIComponent(product.id)}">
                  <img src="${escapeHtml(product.image)}" alt="${escapeHtml(product.name)}" loading="lazy" />
                </a>
                <button type="button" class="wishlist-remove" data-remove-wishlist="${escapeHtml(product.id)}" aria-label="Remove ${escapeHtml(product.name)} from favorites">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2">
                    <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
                  </svg>
                </button>
              </div>
              <div class="wishlist-card-body">
                <a href="/product.html?id=${encodeURIComponent(product.id)}" class="wishlist-card-title">${escapeHtml(product.name)}</a>
                <span class="wishlist-card-price">${formatPrice(product.price)}</span>
                <a href="/product.html?id=${encodeURIComponent(product.id)}" class="btn btn-navy wishlist-view-product">View Product</a>
              </div>
            </article>
          `;
        }).join('')}
      </div>
    `;
  }

  mount.addEventListener('click', (event) => {
    const removeButton = event.target.closest('[data-remove-wishlist]');
    if (removeButton) {
      Store.toggleWishlist(removeButton.dataset.removeWishlist);
      render();
      return;
    }

  });

  window.addEventListener('wishlist:updated', render);

  try {
    products = await apiFetch('/products');
    render();
  } catch (error) {
    countLabel.textContent = 'Could not load favorites';
    mount.innerHTML = `<div class="empty-state"><h3>Could not load favorites</h3><p>${escapeHtml(error.message)}</p></div>`;
  }
});
