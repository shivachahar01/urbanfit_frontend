document.addEventListener('DOMContentLoaded', () => {
  const itemsMount = document.getElementById('cart-items-mount');
  if (!itemsMount) return;
  const subtotalEl = document.getElementById('cart-subtotal');
  const shippingEl = document.getElementById('cart-shipping');
  const totalEl = document.getElementById('cart-total');
  const checkoutBtn = document.getElementById('proceed-checkout-btn');

  checkoutBtn?.addEventListener('click', (event) => {
    if (Store.getToken()) return;

    event.preventDefault();
    const returnTo = encodeURIComponent('/checkout.html');
    window.location.href = `/login.html?returnTo=${returnTo}`;
  });

  function renderCart() {
    const cart = Store.getCart();
    if (!cart.length) {
      itemsMount.innerHTML = `
        <div class="empty-state">
          <h3>Your cart is empty</h3>
          <p style="margin-bottom: 16px;">Explore our latest hoodies, blazers, and essentials.</p>
          <a href="/shop.html" class="btn btn-primary">Continue Shopping</a>
        </div>
      `;
      subtotalEl.textContent = formatPrice(0);
      shippingEl.textContent = formatPrice(0);
      totalEl.textContent = formatPrice(0);
      if (checkoutBtn) checkoutBtn.style.display = 'none';
      return;
    }

    if (checkoutBtn) checkoutBtn.style.display = 'inline-flex';

    itemsMount.innerHTML = cart
      .map(
        (item, index) => `
        <div class="cart-item">
          <img class="cart-item-img" src="${escapeHtml(item.image)}" alt="${escapeHtml(item.name)}" />
          <div class="cart-item-info">
            <h3><a href="/product.html?id=${encodeURIComponent(item.productId)}">${escapeHtml(item.name)}</a></h3>
            <div class="cart-item-meta">Size: ${escapeHtml(item.size)} • Colour: ${escapeHtml(item.color)}</div>
            <div class="qty-control">
              <button type="button" data-qty-minus="${index}">−</button>
              <span>${item.quantity}</span>
              <button type="button" data-qty-plus="${index}">+</button>
            </div>
          </div>
          <div class="cart-item-right">
            <div class="price-wrap">
              <span class="price-current">${formatPrice(item.price * item.quantity)}</span>
            </div>
            <button type="button" class="remove-btn" data-remove-item="${index}">Remove</button>
          </div>
        </div>
      `
      )
      .join('');

    const subtotal = cart.reduce((sum, i) => sum + Number(i.price) * Number(i.quantity), 0);
    const shipping = subtotal >= 1499 ? 0 : 99;
    const total = subtotal + shipping;

    subtotalEl.textContent = formatPrice(subtotal);
    shippingEl.textContent = shipping === 0 ? 'Free' : formatPrice(shipping);
    totalEl.textContent = formatPrice(total);
  }

  itemsMount.addEventListener('click', (e) => {
    const cart = Store.getCart();
    const minus = e.target.closest('[data-qty-minus]');
    const plus = e.target.closest('[data-qty-plus]');
    const rem = e.target.closest('[data-remove-item]');

    if (minus) {
      const idx = Number(minus.getAttribute('data-qty-minus'));
      if (cart[idx].quantity > 1) {
        cart[idx].quantity--;
      } else {
        cart.splice(idx, 1);
      }
      Store.saveCart(cart);
      renderCart();
    } else if (plus) {
      const idx = Number(plus.getAttribute('data-qty-plus'));
      cart[idx].quantity++;
      Store.saveCart(cart);
      renderCart();
    } else if (rem) {
      const idx = Number(rem.getAttribute('data-remove-item'));
      cart.splice(idx, 1);
      Store.saveCart(cart);
      renderCart();
    }
  });

  renderCart();
});
