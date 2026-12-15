/**
 * PEARL PURSE — Storefront interactions (GitHub-backed via Vercel API)
 */
(() => {
  'use strict';

  const FALLBACK_IMAGE =
    'data:image/svg+xml;utf8,' + encodeURIComponent(`
      <svg xmlns="http://www.w3.org/2000/svg" width="900" height="1125" viewBox="0 0 900 1125">
        <rect width="900" height="1125" fill="#181715"/>
        <g fill="none" stroke="#c9a86f" stroke-width="3">
          <path d="M330 470h240a34 34 0 0 1 34 34v190a46 46 0 0 1-46 46H342a46 46 0 0 1-46-46V504a34 34 0 0 1 34-34z"/>
          <path d="M395 470v-42a55 55 0 0 1 110 0v42"/>
        </g>
        <text x="450" y="800" font-family="Georgia,serif" font-size="38" fill="#eee6d8" text-anchor="middle" letter-spacing="8">PEARL PURSE</text>
      </svg>`);

  const $ = (id) => document.getElementById(id);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

  const state = {
    products: [],
    filter: 'all',
    search: '',
    cart: loadJSON('pp_cart', []),
    wishlist: loadJSON('pp_wishlist', []),
    settings: { shipping: { freeAbove: 999, charge: 99 } }
  };

  function loadJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : fallback;
    } catch { return fallback; }
  }
  function saveJSON(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* ignore */ }
  }
  function formatPrice(n) { return '₹' + Number(n || 0).toLocaleString('en-IN'); }
  function escapeHTML(str) {
    return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#039;');
  }
  function getProduct(id) { return state.products.find((p) => String(p.id) === String(id)); }
  function regularPrice(p) { return Number(p && (p.regularPrice ?? p.originalPrice ?? p.price)) || 0; }
  function salePrice(p) {
    if (!p) return 0;
    const regular = regularPrice(p);
    const sale = Number(p.salePrice) || 0;
    return sale > 0 && sale < regular ? sale : (Number(p.price) || regular);
  }
  function discountPercent(p) {
    const regular = regularPrice(p);
    const sale = salePrice(p);
    return regular > 0 && sale < regular ? Math.round(((regular - sale) / regular) * 100) : 0;
  }
  function shippingCharge() {
    const cfg = state.settings.shipping || {};
    const freeAbove = Number(cfg.freeAbove ?? 999);
    const charge = Number(cfg.charge ?? 99);
    return subtotal() >= freeAbove ? 0 : charge;
  }
  function showToast(message) {
    const t = $('toast');
    if (!t) return;
    t.textContent = message;
    t.classList.add('show');
    window.clearTimeout(showToast._t);
    showToast._t = window.setTimeout(() => t.classList.remove('show'), 2400);
  }
  function setFallbacks(scope) {
    $$('img', scope || document).forEach((img) => {
      if (img.dataset.ppFallback === '1') return;
      img.dataset.ppFallback = '1';
      img.addEventListener('error', function h() {
        img.removeEventListener('error', h);
        img.src = FALLBACK_IMAGE;
      });
      if (img.complete && img.naturalWidth === 0) img.src = FALLBACK_IMAGE;
    });
  }

  // ---------------- Products ----------------
  async function loadProducts() {
    try {
      const [productsRes, settingsRes] = await Promise.all([
        fetch('/api/products', { cache: 'no-store' }),
        fetch('/api/public-settings', { cache: 'no-store' }),
      ]);
      const data = await productsRes.json();
      const settingsData = await settingsRes.json();
      if (data.ok && Array.isArray(data.products)) state.products = data.products;
      if (settingsData.ok && settingsData.settings) state.settings = settingsData.settings;
    } catch { /* keep empty */ }
    renderProducts();
    renderBestsellers();
    renderCart();
  }

  function productCardHTML(p, opts = {}) {
    const active = state.wishlist.includes(p.id);
    const badge = p.badge;
    const discount = discountPercent(p);
    const price = salePrice(p);
    const regular = regularPrice(p);
    const href = `/product/${encodeURIComponent(p.slug || p.id)}`;
    return `
      <article class="product-card ${opts.extraClass || ''}" data-product-id="${escapeHTML(p.id)}" data-category="${escapeHTML(p.category)}">
        ${typeof opts.rank === 'number' ? `<p class="bestseller-rank">0${opts.rank}</p>` : ''}
        <div class="product-media">
          <a class="product-media-link" href="${href}" aria-label="View ${escapeHTML(p.name)}">
            <img src="${p.image || ''}" alt="${escapeHTML(p.alt || p.name)}" loading="lazy" decoding="async" />
          </a>
          ${badge ? `<span class="product-badge ${badge === 'Sale' ? 'badge-sale' : ''}">${escapeHTML(badge)}</span>` : ''}
          ${discount > 0 ? `<span class="discount-chip">${discount}% Off</span>` : ''}
          <span class="product-card-arrow" aria-hidden="true">&rarr;</span>
          <button class="wishlist-btn ${active ? 'active' : ''}" data-wishlist-id="${escapeHTML(p.id)}" aria-label="${active ? 'Remove from wishlist' : 'Add to wishlist'}" aria-pressed="${active}">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78L12 21.23l8.84-8.84a5.5 5.5 0 0 0 0-7.78z"/>
            </svg>
          </button>
        </div>
        <div class="product-info">
          <p class="product-category">${escapeHTML(p.categoryLabel || p.category)}</p>
          <h3 class="product-name"><a href="${href}">${escapeHTML(p.name)}</a></h3>
          <p class="product-desc">${escapeHTML(p.description)}</p>
          <div class="product-price-row">
            <span class="product-price">${formatPrice(price)}</span>
            ${regular > price ? `<span class="product-original">${formatPrice(regular)}</span>` : ''}
          </div>
          <div class="product-actions">
            <button class="btn-add-cart" data-add-id="${escapeHTML(p.id)}" ${p.stock <= 0 ? 'disabled' : ''}>${p.stock <= 0 ? 'Out of Stock' : 'Add to Cart'}</button>
          </div>
        </div>
      </article>`;
  }

  function filteredProducts() {
    const q = state.search.trim().toLowerCase();
    return state.products.filter((p) => {
      let ok = true;
      if (state.filter === 'new') ok = !!p.isNew;
      else if (state.filter !== 'all') ok = p.category === state.filter;
      const hay = `${p.name} ${p.categoryLabel} ${p.description} ${p.category}`.toLowerCase();
      return ok && (!q || hay.includes(q));
    });
  }

  function renderProducts() {
    const grid = $('product-grid');
    if (!grid) return;
    const items = filteredProducts();
    grid.innerHTML = items.length
      ? items.map((p) => productCardHTML(p)).join('')
      : '<div class="no-results">No pieces matched your search. Try a different term or clear the filter.</div>';
    const label = state.filter !== 'all' ? ` — ${state.filter}` : '';
    const note = $('results-note');
    if (note) note.textContent = `Showing ${items.length} ${items.length === 1 ? 'piece' : 'pieces'}${label}`;
    setFallbacks(grid);
  }

  function renderBestsellers() {
    const grid = $('bestseller-grid');
    if (!grid) return;
    const items = state.products.filter((p) => p.isBestseller).slice(0, 4);
    grid.innerHTML = items.length
      ? items.map((p, i) => productCardHTML(p, { extraClass: 'bestseller-card', rank: i + 1 })).join('')
      : '<div class="no-results">Best sellers will appear here once selected in the admin dashboard.</div>';
    setFallbacks(grid);
  }

  // ---------------- Cart ----------------
  function cartCount() { return state.cart.reduce((s, i) => s + i.qty, 0); }
  function subtotal() {
    return state.cart.reduce((sum, item) => {
      const p = getProduct(item.id);
      return sum + (p ? salePrice(p) * item.qty : 0);
    }, 0);
  }

  function renderCart() {
    const body = $('cart-body');
    if (!body) return;
    if (!state.cart.length) {
      body.innerHTML = `
        <div class="cart-empty">
          <div class="cart-empty-icon" aria-hidden="true"><svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1"><path d="M6 8V6a6 6 0 1 1 12 0v2"/><path d="M3 8h18l-1 13H4L3 8z"/></svg></div>
          <h4 class="cart-empty-title">Your bag is empty</h4>
          <p class="cart-empty-text">Discover something beautiful and make it yours.</p>
          <a class="btn btn-primary" href="#new-arrivals" id="empty-cart-shop">Shop the Collection</a>
        </div>`;
      const shop = $('empty-cart-shop');
      if (shop) shop.addEventListener('click', closeCart);
    } else {
      body.innerHTML = state.cart.map((item) => {
        const p = getProduct(item.id);
        if (!p) return '';
        return `
          <div class="cart-item" data-cart-id="${p.id}">
            <img class="cart-item-img" src="${p.image || ''}" alt="${escapeHTML(p.alt || p.name)}" loading="lazy" />
            <div class="cart-item-info">
              <div class="cart-item-top">
                <h4 class="cart-item-name">${escapeHTML(p.name)}</h4>
                <button class="cart-item-remove" data-remove-id="${p.id}" aria-label="Remove">&times;</button>
              </div>
              <p class="cart-item-meta">${escapeHTML(p.categoryLabel || p.category)}</p>
              <div class="cart-item-bottom">
                <div class="qty-control">
                  <button class="qty-btn" data-qty-dec="${p.id}" aria-label="Decrease">−</button>
                  <span class="qty-value">${item.qty}</span>
                  <button class="qty-btn" data-qty-inc="${p.id}" aria-label="Increase">+</button>
                </div>
                <span class="cart-item-price">${formatPrice(salePrice(p) * item.qty)}</span>
              </div>
              ${regularPrice(p) > salePrice(p) ? `<p class="cart-item-meta"><s>${formatPrice(regularPrice(p))}</s> · ${formatPrice(salePrice(p))} each</p>` : ''}
            </div>
          </div>`;
      }).join('');
      setFallbacks(body);
    }
    const sub = subtotal();
    const ship = shippingCharge();
    if ($('cart-subtotal')) $('cart-subtotal').textContent = formatPrice(sub);
    if ($('cart-shipping')) $('cart-shipping').textContent = ship === 0 ? 'Complimentary' : formatPrice(ship);
    if ($('cart-grand-total')) $('cart-grand-total').textContent = formatPrice(sub + ship);
    const count = cartCount();
    if ($('cart-count')) {
      $('cart-count').textContent = String(count);
      $('cart-count').classList.toggle('empty', count === 0);
    }
  }

  function addToCart(id) {
    const p = getProduct(id);
    if (!p) return;
    if (p.stock <= 0) { showToast('This piece is currently out of stock.'); return; }
    const existing = state.cart.find((i) => String(i.id) === String(id));
    if (existing) {
      if (existing.qty >= Math.min(20, p.stock)) { showToast('Maximum available quantity reached.'); return; }
      existing.qty += 1;
    } else state.cart.push({ id, qty: 1 });
    saveJSON('pp_cart', state.cart);
    renderCart();
    showToast(`${p.name} added to your bag. View your bag to checkout.`);
  }
  function updateQty(id, delta) {
    const item = state.cart.find((i) => String(i.id) === String(id));
    if (!item) return;
    item.qty += delta;
    if (item.qty <= 0) state.cart = state.cart.filter((i) => String(i.id) !== String(id));
    saveJSON('pp_cart', state.cart);
    renderCart();
  }
  function removeItem(id) {
    state.cart = state.cart.filter((i) => String(i.id) !== String(id));
    saveJSON('pp_cart', state.cart);
    renderCart();
    showToast('Item removed from your bag.');
  }
  function toggleWishlist(id) {
    const idx = state.wishlist.indexOf(id);
    const p = getProduct(id);
    if (idx === -1) state.wishlist.push(id); else state.wishlist.splice(idx, 1);
    saveJSON('pp_wishlist', state.wishlist);
    $$('.wishlist-btn[data-wishlist-id]').forEach((btn) => {
      const active = state.wishlist.includes(btn.getAttribute('data-wishlist-id'));
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    showToast(`${p ? p.name : 'Item'} ${idx === -1 ? 'saved to' : 'removed from'} wishlist.`);
  }

  // ---------------- Drawers / Menus ----------------
  function openCart() {
    $('cart-overlay')?.classList.add('open');
    $('cart-drawer')?.classList.add('open');
    document.body.classList.add('cart-open');
  }
  function closeCart() {
    $('cart-overlay')?.classList.remove('open');
    $('cart-drawer')?.classList.remove('open');
    document.body.classList.remove('cart-open');
  }
  function openNav() {
    $('main-nav')?.classList.add('open');
    $('nav-overlay')?.classList.add('open');
    $('mobile-menu-toggle')?.setAttribute('aria-expanded', 'true');
    document.body.classList.add('nav-open');
  }
  function closeNav() {
    $('main-nav')?.classList.remove('open');
    $('nav-overlay')?.classList.remove('open');
    $('mobile-menu-toggle')?.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('nav-open');
  }
  function openSearch() {
    $('search-bar')?.classList.add('open');
    $('search-toggle')?.setAttribute('aria-expanded', 'true');
    window.setTimeout(() => $('search-input')?.focus(), 40);
  }
  function closeSearch() {
    $('search-bar')?.classList.remove('open');
    $('search-toggle')?.setAttribute('aria-expanded', 'false');
  }

  // ---------------- Modal / Policies ----------------
  function openModal(title, content) {
    $('modal-title').textContent = title;
    $('modal-body').innerHTML = content;
    $('modal-overlay').classList.add('open');
    document.body.classList.add('modal-open');
  }
  function closeModal() {
    $('modal-overlay')?.classList.remove('open');
    document.body.classList.remove('modal-open');
  }

  function showPolicy(type) {
    if (type === 'privacy') {
      openModal('Privacy Policy', '<p>At Pearl Purse, we respect your privacy and are committed to protecting your personal information.</p><p>We collect information you provide during orders or newsletter signup to process orders and share updates you opt into. We do not sell your personal data.</p><p>Contact: hello@pearlpurse.com</p>');
    } else {
      openModal('Terms & Conditions', '<p>By accessing this website, you agree to our terms. Prices are listed in INR. Orders are subject to availability and confirmation.</p><p>Complimentary shipping is available on orders above ₹999. For support, contact hello@pearlpurse.com.</p>');
    }
  }

  // ---------------- Events ----------------
  function setFilter(filter) {
    state.filter = filter;
    $$('.filter-tab').forEach((t) => t.classList.toggle('active', t.getAttribute('data-filter') === filter));
    renderProducts();
  }
  function scrollTo(id) {
    const el = $(id);
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY - ($('site-header')?.offsetHeight || 0) - 16;
    window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
  }

  function bind() {
    $('mobile-menu-toggle')?.addEventListener('click', openNav);
    $('mobile-nav-close')?.addEventListener('click', closeNav);
    $('nav-overlay')?.addEventListener('click', closeNav);
    $$('.nav-link').forEach((link) => link.addEventListener('click', (e) => {
      const f = link.getAttribute('data-filter');
      if (f) { e.preventDefault(); setFilter(f); scrollTo('new-arrivals'); }
      closeNav();
    }));

    $('cart-trigger')?.addEventListener('click', openCart);
    $('cart-close')?.addEventListener('click', closeCart);
    $('cart-overlay')?.addEventListener('click', closeCart);
    $('continue-shopping')?.addEventListener('click', closeCart);
    $('checkout-btn')?.addEventListener('click', () => {
      closeCart();
      window.location.href = '/checkout';
    });

    $('search-toggle')?.addEventListener('click', () => ($('search-bar').classList.contains('open') ? closeSearch() : openSearch()));
    $('search-close')?.addEventListener('click', () => { $('search-input').value = ''; state.search = ''; renderProducts(); closeSearch(); });
    $('search-input')?.addEventListener('input', (e) => { state.search = e.target.value; renderProducts(); });

    $$('.filter-tab').forEach((tab) => tab.addEventListener('click', () => setFilter(tab.getAttribute('data-filter') || 'all')));
    $$('.category-card[data-category]').forEach((card) => card.addEventListener('click', (e) => { e.preventDefault(); setFilter(card.getAttribute('data-category')); scrollTo('new-arrivals'); }));
    $$('.footer-links a[data-category]').forEach((link) => link.addEventListener('click', (e) => { e.preventDefault(); setFilter(link.getAttribute('data-category')); scrollTo('new-arrivals'); }));

    $('hero-shop-btn')?.addEventListener('click', (e) => { e.preventDefault(); setFilter('all'); scrollTo('new-arrivals'); });
    $('hero-explore-btn')?.addEventListener('click', (e) => { e.preventDefault(); setFilter('new'); scrollTo('new-arrivals'); });

    document.addEventListener('click', (e) => {
      const add = e.target.closest('[data-add-id]');
      if (add) return addToCart(add.getAttribute('data-add-id'));
      const wish = e.target.closest('[data-wishlist-id]');
      if (wish) return toggleWishlist(wish.getAttribute('data-wishlist-id'));
      const dec = e.target.closest('[data-qty-dec]');
      if (dec) return updateQty(dec.getAttribute('data-qty-dec'), -1);
      const inc = e.target.closest('[data-qty-inc]');
      if (inc) return updateQty(inc.getAttribute('data-qty-inc'), 1);
      const rm = e.target.closest('[data-remove-id]');
      if (rm) return removeItem(rm.getAttribute('data-remove-id'));
    });

    const form = $('newsletter-form');
    form?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const input = $('newsletter-email');
      const msg = $('newsletter-message');
      const email = input.value.trim();
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        msg.textContent = 'Please enter a valid email address.';
        msg.className = 'form-message error';
        input.focus();
        return;
      }
      try {
        await fetch('/api/subscribers', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email }) });
        msg.textContent = 'Thank you for joining the Pearl Purse Club.';
        msg.className = 'form-message success';
        input.value = '';
        showToast('Welcome to the Pearl Purse Club.');
      } catch {
        msg.textContent = 'Unable to subscribe right now. Please try again.';
        msg.className = 'form-message error';
      }
    });

    $('modal-close')?.addEventListener('click', closeModal);
    $('modal-overlay')?.addEventListener('click', (e) => { if (e.target === $('modal-overlay')) closeModal(); });
    $('privacy-link')?.addEventListener('click', (e) => { e.preventDefault(); showPolicy('privacy'); });
    $('terms-link')?.addEventListener('click', (e) => { e.preventDefault(); showPolicy('terms'); });
    $('back-to-top')?.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { closeCart(); closeModal(); closeNav(); closeSearch(); }
    });
    document.addEventListener('click', (e) => {
      const a = e.target.closest('a[href^="#"]');
      if (!a) return;
      const href = a.getAttribute('href');
      if (!href || href === '#') return;
      if (a.hasAttribute('data-category') || ['hero-shop-btn', 'hero-explore-btn', 'empty-cart-shop'].includes(a.id)) return;
      const target = document.querySelector(href);
      if (target) { e.preventDefault(); closeNav(); scrollTo(target.id); }
    });
    window.addEventListener('scroll', () => {
      $('site-header')?.classList.toggle('scrolled', window.scrollY > 10);
      $('back-to-top')?.classList.toggle('visible', window.scrollY > 700);
    }, { passive: true });
  }

  function init() {
    bind();
    loadProducts();
    setFallbacks(document);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
