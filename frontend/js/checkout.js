document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('checkout-form');
  if (!form) return;
  if (!Store.getToken()) {
    window.location.href = '/login.html?returnTo=%2Fcheckout.html';
    return;
  }
  const summaryMount = document.getElementById('checkout-items-mount');
  const subtotalEl = document.getElementById('checkout-subtotal');
  const shippingEl = document.getElementById('checkout-shipping');
  const totalEl = document.getElementById('checkout-total');
  const saveAddressBtn = document.getElementById('save-address-btn');
  const editAddressBtn = document.getElementById('edit-address-btn');
  const addressFields = [form.street, form.city, form.state, form.zip];

  const cart = Store.getCart();
  const user = Store.getUser();

  if (!cart.length) {
    window.location.href = '/cart.html';
    return;
  }

  if (user) {
    if (form.customerName) form.customerName.value = user.name || '';
    if (form.customerEmail) form.customerEmail.value = user.email || '';
    if (form.customerPhone) form.customerPhone.value = user.phone || '';
    const savedAddress = user.shippingAddress;
    if (savedAddress) {
      form.street.value = savedAddress.street || '';
      form.city.value = savedAddress.city || '';
      form.state.value = savedAddress.state || '';
      form.zip.value = savedAddress.zip || '';
      addressFields.forEach((field) => {
        field.readOnly = true;
      });
      saveAddressBtn.hidden = true;
      editAddressBtn.hidden = false;
    } else if (form.street && user.address) {
      form.street.value = user.address;
    }
  }

  saveAddressBtn?.addEventListener('click', async () => {
    const invalidField = addressFields.find((field) => !field.checkValidity());
    if (invalidField) {
      invalidField.reportValidity();
      return;
    }

    saveAddressBtn.disabled = true;
    saveAddressBtn.textContent = 'Saving...';

    try {
      const response = await apiFetch('/auth/profile', {
        method: 'PUT',
        body: JSON.stringify({
          shippingAddress: {
            street: form.street.value.trim(),
            city: form.city.value.trim(),
            state: form.state.value.trim(),
            zip: form.zip.value.trim(),
            country: 'India'
          }
        })
      });
      Store.setAuth(response.user, Store.getToken());
      addressFields.forEach((field) => {
        field.readOnly = true;
      });
      saveAddressBtn.hidden = true;
      editAddressBtn.hidden = false;
      showToast('Address saved successfully!', 'success');
    } catch (error) {
      showToast(error.message, 'error');
    } finally {
      saveAddressBtn.disabled = false;
      saveAddressBtn.textContent = 'Save Address';
    }
  });

  editAddressBtn?.addEventListener('click', () => {
    addressFields.forEach((field) => {
      field.readOnly = false;
    });
    editAddressBtn.hidden = true;
    saveAddressBtn.hidden = false;
    form.street.focus();
  });

  summaryMount.innerHTML = cart
    .map(
      (i) => `
      <div class="summary-row" style="align-items: center;">
        <span>${i.quantity}x ${escapeHtml(i.name)} (${escapeHtml(i.size)}, ${escapeHtml(i.color)})</span>
        <strong>${formatPrice(i.price * i.quantity)}</strong>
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

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const submitBtn = form.querySelector('button[type="submit"]');
    submitBtn.disabled = true;
    submitBtn.textContent = 'Placing Order...';

    try {
      const orderPayload = {
        customerName: form.customerName.value.trim(),
        customerEmail: form.customerEmail.value.trim(),
        customerPhone: form.customerPhone.value.trim(),
        shippingAddress: {
          street: form.street.value.trim(),
          city: form.city.value.trim(),
          state: form.state.value.trim(),
          zip: form.zip.value.trim(),
          country: 'India'
        },
        paymentMethod: form.paymentMethod.value,
        items: cart
      };

      const order = await apiFetch('/orders', {
        method: 'POST',
        body: JSON.stringify(orderPayload)
      });

      Store.saveCart([]);
      showToast(`Order ${order.id} placed successfully!`, 'success');

      document.getElementById('checkout-container').innerHTML = `
        <div class="card-box" style="max-width: 600px; margin: 36px auto; text-align: center;">
          <div style="font-size: 42px; margin-bottom: 10px;">✓</div>
          <h2 style="margin-bottom: 8px;">Thank you, ${escapeHtml(order.customerName)}!</h2>
          <p style="color: var(--ink-muted); margin-bottom: 20px;">
            Your order <strong>${escapeHtml(order.id)}</strong> has been received and sent to our team.
          </p>
          <div style="background: var(--surface-soft); padding: 16px; border-radius: 12px; text-align: left; margin-bottom: 22px; font-size: 14px;">
            <div><strong>Total Paid:</strong> ${formatPrice(order.total)} (${escapeHtml(order.paymentMethod)})</div>
            <div><strong>Status:</strong> ${escapeHtml(order.status)}</div>
          </div>
          <div style="display: flex; gap: 12px; justify-content: center; flex-wrap: wrap;">
            <a href="/orders.html" class="btn btn-primary">View My Orders</a>
            <a href="/shop.html" class="btn btn-outline">Continue Shopping</a>
          </div>
        </div>
      `;
    } catch (err) {
      showToast(err.message, 'error');
      submitBtn.disabled = false;
      submitBtn.textContent = 'Place Order';
    }
  });
});
