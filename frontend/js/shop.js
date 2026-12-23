document.addEventListener('DOMContentLoaded', async () => {
  const grid = document.getElementById('shop-products-grid');
  if (!grid) return;
  const filterChips = document.querySelectorAll('.filter-chip');
  const sortSelect = document.getElementById('shop-sort');
  const sortButton = document.getElementById('shop-sort-button');
  const sortMenu = document.getElementById('shop-sort-menu');
  const sortLabel = sortButton?.querySelector('.sort-select-label');
  const sortOptions = document.querySelectorAll('.sort-option');
  const countLabel = document.getElementById('shop-count');

  const params = new URLSearchParams(window.location.search);
  let activeCategory = params.get('category') || 'All';
  let activeSort = params.get('sort') || 'default';

  if (sortSelect) sortSelect.value = activeSort;
  if (sortLabel) {
    const activeOption = Array.from(sortOptions).find(
      (option) => option.dataset.value === activeSort
    );
    if (activeOption) sortLabel.textContent = activeOption.textContent;
  }
  sortOptions.forEach((option) => {
    const active = option.dataset.value === activeSort;
    option.classList.toggle('active', active);
    option.setAttribute('aria-selected', String(active));
  });

  const updateUrl = () => {
    const url = new URL(window.location.href);
    if (activeCategory && activeCategory !== 'All') {
      url.searchParams.set('category', activeCategory);
    } else {
      url.searchParams.delete('category');
    }
    if (activeSort !== 'default') {
      url.searchParams.set('sort', activeSort);
    } else {
      url.searchParams.delete('sort');
    }
    pageNavigation.pushUrl(url);
  };

  filterChips.forEach((chip) => {
    const cat = chip.getAttribute('data-category');
    chip.classList.toggle('active', cat.toLowerCase() === activeCategory.toLowerCase());
    chip.addEventListener('click', () => {
      activeCategory = cat;
      filterChips.forEach((c) => c.classList.remove('active'));
      chip.classList.add('active');
      updateUrl();
      loadProducts();
    });
  });

  if (sortSelect) {
    sortSelect.addEventListener('change', () => {
      activeSort = sortSelect.value;
      updateUrl();
      loadProducts();
    });
  }

  const closeSortMenu = () => {
    if (!sortButton || !sortMenu) return;
    sortMenu.hidden = true;
    sortButton.setAttribute('aria-expanded', 'false');
  };

  sortButton?.addEventListener('click', () => {
    if (!sortMenu) return;
    const isOpen = !sortMenu.hidden;
    sortMenu.hidden = isOpen;
    sortButton.setAttribute('aria-expanded', String(!isOpen));
  });

  sortOptions.forEach((option) => {
    option.addEventListener('click', () => {
      if (!sortSelect || !sortLabel) return;
      sortSelect.value = option.dataset.value;
      sortLabel.textContent = option.textContent;
      sortOptions.forEach((item) => {
        const isActive = item === option;
        item.classList.toggle('active', isActive);
        item.setAttribute('aria-selected', String(isActive));
      });
      closeSortMenu();
      sortSelect.dispatchEvent(new Event('change', { bubbles: true }));
    });
  });

  document.addEventListener('click', (event) => {
    if (!sortButton?.contains(event.target) && !sortMenu?.contains(event.target)) {
      closeSortMenu();
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeSortMenu();
  });

  async function loadProducts() {
    try {
      const qs = new URLSearchParams();
      if (activeCategory && activeCategory !== 'All') qs.set('category', activeCategory);
      if (activeSort !== 'default') qs.set('sort', activeSort);

      const products = await apiFetch(`/products?${qs.toString()}`);
      if (countLabel) {
        countLabel.textContent = `${products.length} item${products.length === 1 ? '' : 's'}`;
      }
      grid.innerHTML = products.length
        ? products.map(renderProductCard).join('')
        : '<div class="empty-state" style="grid-column: 1 / -1;"><h3>No matching pieces</h3><p>Try clearing your filter or search query.</p></div>';
    } catch (err) {
      grid.innerHTML = `<div class="empty-state" style="grid-column: 1 / -1;"><h3>Error loading catalog</h3><p>${escapeHtml(err.message)}</p></div>`;
    }
  }

  loadProducts();
});
