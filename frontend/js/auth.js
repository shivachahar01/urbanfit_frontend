document.addEventListener('DOMContentLoaded', () => {
  const loginForm = document.getElementById('login-form');
  const registerForm = document.getElementById('register-form');
  const params = new URLSearchParams(window.location.search);
  const returnTo = params.get('returnTo');
  const safeReturnTo =
    returnTo && returnTo.startsWith('/') && !returnTo.startsWith('//')
      ? returnTo
      : '/index.html';
  if (!loginForm && !registerForm) return;

  if (loginForm) {
    if (params.get('admin') === '1') {
      const emailInput = loginForm.querySelector('[name="email"]');
      if (emailInput && !emailInput.value) emailInput.value = 'admin@urbanfit.com';
    }

    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const res = await apiFetch('/auth/login', {
          method: 'POST',
          body: JSON.stringify({
            email: loginForm.email.value.trim(),
            password: loginForm.password.value
          })
        });
        Store.setAuth(res.user, res.token);
        showToast(`Welcome back, ${res.user.name}!`, 'success');
        setTimeout(() => {
          window.location.href =
            res.user.role === 'admin'
              ? '/admin/dashboard.html'
              : safeReturnTo;
        }, 400);
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  }

  if (registerForm) {
    registerForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const res = await apiFetch('/auth/register', {
          method: 'POST',
          body: JSON.stringify({
            name: registerForm.name.value.trim(),
            email: registerForm.email.value.trim(),
            phone: registerForm.phone.value.trim(),
            password: registerForm.password.value
          })
        });
        Store.setAuth(res.user, res.token);
        showToast('Account created!', 'success');
        setTimeout(() => {
          window.location.href = safeReturnTo;
        }, 400);
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  }
});
