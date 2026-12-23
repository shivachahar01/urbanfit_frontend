document.addEventListener('DOMContentLoaded', async () => {
  const heroSection = document.getElementById('hero-banner-section');
  const spotlightSection = document.getElementById('spotlight-section');
  const featuredGrid = document.getElementById('featured-products-grid');
  if (!heroSection && !spotlightSection && !featuredGrid) return;
  const categoryStripTrack = document.querySelector('.category-strip-track');
  const categorySlideHint = document.querySelector('.category-slide-hint');

  if (categoryStripTrack && categorySlideHint) {
    const updateCategorySlideHint = () => {
      categorySlideHint.hidden =
        categoryStripTrack.scrollWidth <= categoryStripTrack.clientWidth;
    };

    updateCategorySlideHint();

    if ('ResizeObserver' in window) {
      new ResizeObserver(updateCategorySlideHint).observe(categoryStripTrack);
    } else {
      window.addEventListener('resize', updateCategorySlideHint);
    }
  }

  try {
    const [banner, products] = await Promise.all([
      apiFetch('/banner'),
      apiFetch('/products')
    ]);

    if (heroSection && banner) {
      heroSection.innerHTML = `
        <img class="hero-bg-image" src="${escapeHtml(banner.image)}" alt="${escapeHtml(banner.title)}" />
        <div class="hero-overlay"></div>
        <div class="hero-content">
          <span class="hero-badge">${escapeHtml(banner.badge || 'New Collection')}</span>
          <h1 class="hero-title">${escapeHtml(banner.title)}</h1>
          <p class="hero-subtitle">${escapeHtml(banner.subtitle)}</p>
          <a href="${escapeHtml(banner.ctaLink || '/shop.html')}" class="btn btn-sand hero-cta">
            ${escapeHtml(banner.ctaText || 'Shop Now')} →
          </a>
        </div>
      `;
    }

    if (spotlightSection && banner) {
      spotlightSection.innerHTML = `
        <a href="${escapeHtml(banner.spotlightLeftLink || '/shop.html?category=Hoodies')}" class="spotlight-card">
          <div class="spotlight-copy">
            <span>${escapeHtml(banner.spotlightLeftSubtitle || 'New Collection')}</span>
            <h3>${escapeHtml(banner.spotlightLeftTitle || 'Oversize Hoodie')}</h3>
            <span class="spotlight-arrow">→</span>
          </div>
          <div class="spotlight-media">
            <img src="${escapeHtml(banner.spotlightLeftImage || '/assets/images/oversize-hoodie-beige.jpg')}" alt="${escapeHtml(banner.spotlightLeftTitle)}" />
          </div>
        </a>
        <a href="${escapeHtml(banner.spotlightRightLink || '/product.html?id=prod_solene_blazer')}" class="spotlight-card dark">
          <div class="spotlight-copy">
            <span>${escapeHtml(banner.spotlightRightSubtitle || 'Tailored Essentials')}</span>
            <h3>${escapeHtml(banner.spotlightRightTitle || 'Solene Blazer')}</h3>
            <span class="spotlight-arrow">→</span>
          </div>
          <div class="spotlight-media">
            <img src="${escapeHtml(banner.spotlightRightImage || '/assets/images/solene-blazer.jpg')}" alt="${escapeHtml(banner.spotlightRightTitle)}" />
          </div>
        </a>
      `;
    }

    if (featuredGrid) {
      const featured = products.filter((p) => p.featured).slice(0, 8);
      const listToShow = featured.length ? featured : products.slice(0, 8);
      featuredGrid.innerHTML = listToShow.length
        ? listToShow.map(renderProductCard).join('')
        : '<div class="empty-state"><h3>No products found</h3><p>Add products from the Admin Panel.</p></div>';
    }
  } catch (err) {
    if (featuredGrid) {
      featuredGrid.innerHTML = `<div class="empty-state"><h3>Could not load store</h3><p>${escapeHtml(err.message)}</p></div>`;
    }
  }
});
