/**
 * PEARL PURSE — Storefront interactions
 * Vanilla JS: products, filters, cart, wishlist, search, newsletter, modal.
 */
(() => {
  'use strict';

  // ----------------------------
  // Data
  // ----------------------------
  const FALLBACK_IMAGE =
    'data:image/svg+xml;utf8,' +
    encodeURIComponent(`
      <svg xmlns="http://www.w3.org/2000/svg" width="900" height="1125" viewBox="0 0 900 1125">
        <defs>
          <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#EFE7DA"/>
            <stop offset="100%" stop-color="#DCCEBB"/>
          </linearGradient>
        </defs>
        <rect width="900" height="1125" fill="url(#g)"/>
        <g fill="none" stroke="#A8947E" stroke-width="2">
          <path d="M350 470h200a30 30 0 0 1 30 30v170a40 40 0 0 1-40 40H360a40 40 0 0 1-40-40V500a30 30 0 0 1 30-30z"/>
          <path d="M400 470v-40a50 50 0 0 1 100 0v40"/>
        </g>
        <text x="450" y="790" font-family="Georgia,serif" font-size="34" fill="#6E5E50" text-anchor="middle" letter-spacing="6">PEARL PURSE</text>
      </svg>
    `);

  const PRODUCTS = [
    {
      id: 'pp-01',
      name: 'The Ivory Tote',
      category: 'tote',
      categoryLabel: 'Tote Bag',
      price: 3499,
      originalPrice: 4299,
      badge: 'Bestseller',
      description: 'A spacious everyday tote in a soft ivory finish, made for effortless elegance.',
      image: 'https://images.unsplash.com/photo-1594223274512-ad4803739b7c?auto=format&fit=crop&w=900&h=1125&q=80',
      alt: 'Ivory toned luxury tote handbag',
      isNew: true,
      isBestseller: true
    },
    {
      id: 'pp-02',
      name: 'The Sienna Shoulder',
      category: 'shoulder',
      categoryLabel: 'Shoulder Bag',
      price: 2999,
      originalPrice: 3699,
      badge: 'New',
      description: 'A structured shoulder silhouette with warm tones and timeless appeal.',
      image: 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=900&h=1125&q=80',
      alt: 'Elegant shoulder handbag in warm tones',
      isNew: true,
      isBestseller: true
    },
    {
      id: 'pp-03',
      name: 'The Noir Sling',
      category: 'sling',
      categoryLabel: 'Sling Bag',
      price: 2499,
      originalPrice: 3199,
      badge: 'Sale',
      description: 'A compact sling that carries your essentials with polished ease.',
      image: 'https://images.unsplash.com/photo-1591561954557-26941169b49e?auto=format&fit=crop&w=900&h=1125&q=80',
      alt: 'Classic sling handbag',
      isNew: true,
      isBestseller: false
    },
    {
      id: 'pp-04',
      name: 'The Pearl Clutch',
      category: 'clutch',
      categoryLabel: 'Clutch',
      price: 1999,
      originalPrice: 2599,
      badge: 'New',
      description: 'An evening clutch with a refined finish, perfect for special moments.',
      image: 'https://images.unsplash.com/photo-1564422167509-4f8763ff046e?auto=format&fit=crop&w=900&h=1125&q=80',
      alt: 'Elegant clutch bag',
      isNew: true,
      isBestseller: false
    },
    {
      id: 'pp-05',
      name: 'The Caramel Carryall',
      category: 'tote',
      categoryLabel: 'Tote Bag',
      price: 3899,
      originalPrice: 4599,
      badge: 'Bestseller',
      description: 'Generously sized with a graceful drape, designed for work and weekends.',
      image: 'https://images.unsplash.com/photo-1598532163257-ae3c6b2524b6?auto=format&fit=crop&w=900&h=1125&q=80',
      alt: 'Caramel brown tote handbag',
      isNew: true,
      isBestseller: true
    },
    {
      id: 'pp-06',
      name: 'The Blush Shoulder',
      category: 'shoulder',
      categoryLabel: 'Shoulder Bag',
      price: 2799,
      originalPrice: 3299,
      badge: 'New',
      description: 'Soft curves and a delicate hue for a feminine, modern look.',
      image: 'https://images.unsplash.com/photo-1566150905458-1bf1fc113f0d?auto=format&fit=crop&w=900&h=1125&q=80',
      alt: 'Blush shoulder bag',
      isNew: true,
      isBestseller: false
    },
    {
      id: 'pp-07',
      name: 'The City Sling',
      category: 'sling',
      categoryLabel: 'Sling Bag',
      price: 2299,
      originalPrice: 2899,
      badge: 'Sale',
      description: 'Lightweight and hands-free, crafted for the woman on the move.',
      image: 'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=900&h=1125&q=80',
      alt: 'Compact city sling bag',
      isNew: false,
      isBestseller: true
    },
    {
      id: 'pp-08',
      name: 'The Champagne Clutch',
      category: 'clutch',
      categoryLabel: 'Clutch',
      price: 2199,
      originalPrice: 2799,
      badge: 'New',
      description: 'A luminous clutch that adds a touch of celebration to any look.',
      image: 'https://images.unsplash.com/photo-1590874103328-eac38a683ce7?auto=format&fit=crop&w=900&h=1125&q=80',
      alt: 'Champagne toned clutch handbag',
      isNew: true,
      isBestseller: false
    }
  ];

  const BEST_SELLER_IDS = ['pp-01', 'pp-02', 'pp-05', 'pp-07'];

  // ----------------------------
  // State
  // ----------------------------
  const state = {
    filter: 'all',
    search: '',
    cart: loadJSON('pp_cart', []),
    wishlist: loadJSON('pp_wishlist', [])
  };

  // ----------------------------
  // Elements
  // ----------------------------
  const $ = (id) => document.getElementById(id);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

  const productGrid = $('product-grid');
  const bestsellerGrid = $('bestseller-grid');
  const resultsNote = $('results-note');
  const cartCountEl = $('cart-count');
  const cartDrawer = $('cart-drawer');
  const cartOverlay = $('cart-overlay');
  const cartBody = $('cart-body');
  const cartTotalEl = $('cart-total');
  const searchBar = $('search-bar');
  const searchInput = $('search-input');
  const searchHint = $('search-hint');
  const toastEl = $('toast');
  const header = $('site-header');
  const backToTop = $('back-to-top');

  // ----------------------------
  // Utilities
  // ----------------------------
  function loadJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function saveJSON(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      // ignore storage errors
    }
  }

  function formatPrice(n) {
    return '₹' + Number(n).toLocaleString('en-IN');
  }

  function escapeHTML(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function getProduct(id) {
    return PRODUCTS.find((p) => p.id === id);
  }

  function cartQtyTotal() {
    return state.cart.reduce((sum, item) => sum + item.qty, 0);
  }

  function cartSubtotal() {
    return state.cart.reduce((sum, item) => {
      const p = getProduct(item.id);
      return sum + (p ? p.price * item.qty : 0);
    }, 0);
  }

  function showToast(message) {
    toastEl.textContent = message;
    toastEl.classList.add('show');
    window.clearTimeout(showToast._t);
    showToast._t = window.setTimeout(() => {
      toastEl.classList.remove('show');
    }, 2200);
  }

  function setImageFallback(img) {
    img.addEventListener('error', function handler() {
      img.removeEventListener('error', handler);
      img.src = FALLBACK_IMAGE;
      img.style.objectFit = 'cover';
    });
  }

  function attachImageFallbacks(scope) {
    $$('img', scope || document).forEach((img) => {
      if (img.dataset.fallbackBound === '1') return;
      img.dataset.fallbackBound = '1';
      setImageFallback(img);
      // If already failed before listener attached (rare), handle it.
      if (img.complete && img.naturalWidth === 0) {
        img.src = FALLBACK_IMAGE;
      }
    });
  }

  // ----------------------------
  // Rendering
  // ----------------------------
  function productCardHTML(p, options) {
    const opts = options || {};
    const inWishlist = state.wishlist.includes(p.id);
    const badgeClass = p.badge === 'Sale' ? 'badge-sale' : '';
    const showRank = typeof opts.rank === 'number';
    const price = p.price || 0;
    const whatsappNumber = '917303321019'; // From settings.json
    const encodedName = encodeURIComponent(p.name);
    const encodedPrice = encodeURIComponent(price.toLocaleString('en-IN'));
    const whatsappUrl = `https://wa.me/${whatsappNumber.replace('+', '')}?text=${encodeURIComponent(`Hello Pearl Purse! I am interested in this handbag. Product Name: ${p.name}. Product Price: ₹${price}`)}`;
    return `
      <article class="product-card ${opts.extraClass || ''}" data-product-id="${p.id}" data-category="${p.category}">
        ${showRank ? `<p class="bestseller-rank">0${opts.rank}</p>` : ''}
        <div class="product-media">
          <img src="${p.image}" alt="${escapeHTML(p.alt)}" loading="lazy" decoding="async" />
          ${p.badge ? `<span class="product-badge ${badgeClass}">${escapeHTML(p.badge)}</span>` : ''}
          <button class="wishlist-btn ${inWishlist ? 'active' : ''}" data-wishlist-id="${p.id}" aria-label="${inWishlist ? 'Remove from wishlist' : 'Add to wishlist'}" aria-pressed="${inWishlist ? 'true' : 'false'}">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78L12 21.23l8.84-8.84a5.5 5.5 0 0 0 0-7.78z"/>
            </svg>
          </button>
        </div>
        <div class="product-info">
          <p class="product-category">${escapeHTML(p.categoryLabel)}</p>
          <h3 class="product-name">${escapeHTML(p.name)}</h3>
          <p class="product-desc">${escapeHTML(p.description)}</p>
          <div class="product-price-row">
            <span class="product-price">${formatPrice(p.price)}</span>
            ${p.originalPrice ? `<span class="product-original">${formatPrice(p.originalPrice)}</span>` : ''}
          </div>
          <div class="product-actions">
            <button class="btn-add-cart" data-add-id="${p.id}">Add to Cart</button>
            <button class="btn-wa-enquire" data-wa-url="${whatsappUrl}" aria-label="Enquire on WhatsApp">Enquire on WhatsApp</button>
          </div>
        </div>
      </article>
    `;
  }

  function getFilteredProducts() {
    const q = state.search.trim().toLowerCase();
    return PRODUCTS.filter((p) => {
      const matchesFilter = state.filter === 'all' ? true : p.category === state.filter;
      const hay = (p.name + ' ' + p.categoryLabel + ' ' + p.description + ' ' + p.category).toLowerCase();
      const matchesSearch = q === '' ? true : hay.indexOf(q) !== -1;
      // "New Arrivals" nav means show new items; but we treat it as a filter cue.
      // We'll handle "new" as a special filter value.
      if (state.filter === 'new') {
        return p.isNew && (q === '' ? true : hay.indexOf(q) !== -1);
      }
      return matchesFilter && matchesSearch;
    });
  }

  function renderProducts() {
    const items = getFilteredProducts();
    if (items.length === 0) {
      productGrid.innerHTML = `
        <div class="no-results">
          <p>No pieces matched your search.</p>
          <p style="margin-top:8px; font-size:13px; color:#8A7D72;">Try a different term or clear the filter.</p>
        </div>
      `;
    } else {
      productGrid.innerHTML = items.map((p) => productCardHTML(p)).join('');
    }

    const label = describeFilter();
    resultsNote.textContent = `Showing ${items.length} ${items.length === 1 ? 'piece' : 'pieces'}${label ? ' â€” ' + label : ''}`;
    attachImageFallbacks(productGrid);
  }

  function describeFilter() {
    const parts = [];
    if (state.filter && state.filter !== 'all') {
      const map = { tote: 'Tote Bags', shoulder: 'Shoulder Bags', sling: 'Sling Bags', clutch: 'Clutches', new: 'New Arrivals' };
      parts.push(map[state.filter] || state.filter);
    }
    if (state.search.trim()) {
      parts.push('search: "' + state.search.trim() + '"');
    }
    return parts.join(', ');
  }

  function renderBestsellers() {
    const items = BEST_SELLER_IDS.map((id) => getProduct(id)).filter(Boolean);
    bestsellerGrid.innerHTML = items.map((p, i) => productCardHTML(p, { extraClass: 'bestseller-card', rank: i + 1 })).join('');
    attachImageFallbacks(bestsellerGrid);
  }

  function renderCart() {
    if (state.cart.length === 0) {
      cartBody.innerHTML = `
        <div class="cart-empty">
          <div class="cart-empty-icon" aria-hidden="true">
            <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round"><path d="M6 8V6a6 6 0 1 1 12 0v2"/><path d="M3 8h18l-1 13H4L3 8z"/></svg>
          </div>
          <h4 class="cart-empty-title">Your bag is empty</h4>
          <p class="cart-empty-text">Discover something beautiful and make it yours.</p>
          <a class="btn btn-primary" href="#new-arrivals" id="empty-cart-shop">Shop the Collection</a>
        </div>
      `;
      const emptyShop = $('empty-cart-shop');
      if (emptyShop) {
        emptyShop.addEventListener('click', function () { closeCart(); });
      }
    } else {
      cartBody.innerHTML = state.cart.map((item) => {
        const p = getProduct(item.id);
        if (!p) return '';
        return `
          <div class="cart-item" data-cart-id="${p.id}">
            <img class="cart-item-img" src="${p.image}" alt="${escapeHTML(p.alt)}" loading="lazy" decoding="async" />
            <div class="cart-item-info">
              <div class="cart-item-top">
                <h4 class="cart-item-name">${escapeHTML(p.name)}</h4>
                <button class="cart-item-remove" data-remove-id="${p.id}" aria-label="Remove ${escapeHTML(p.name)}">&times;</button>
              </div>
              <p class="cart-item-meta">${escapeHTML(p.categoryLabel)}</p>
              <div class="cart-item-bottom">
                <div class="qty-control" aria-label="Quantity controls">
                  <button class="qty-btn" data-qty-dec="${p.id}" aria-label="Decrease quantity">âˆ’</button>
                  <span class="qty-value" aria-live="polite">${item.qty}</span>
                  <button class="qty-btn" data-qty-inc="${p.id}" aria-label="Increase quantity">+</button>
                </div>
                <span class="cart-item-price">${formatPrice(p.price * item.qty)}</span>
              </div>
            </div>
          </div>
        `;
      }).join('');
      attachImageFallbacks(cartBody);
    }

    cartTotalEl.textContent = formatPrice(cartSubtotal());
    const count = cartQtyTotal();
    cartCountEl.textContent = String(count);
    cartCountEl.classList.toggle('empty', count === 0);
  }

  function syncWishlistButtons() {
    $$('.wishlist-btn[data-wishlist-id]').forEach((btn) => {
      const id = btn.getAttribute('data-wishlist-id');
      const active = state.wishlist.includes(id);
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      btn.setAttribute('aria-label', active ? 'Remove from wishlist' : 'Add to wishlist');
    });
  }


  // ----------------------------
  // Cart actions
  // ----------------------------
  function addToCart(id) {
    const product = getProduct(id);
    if (!product) return;
    const existing = state.cart.find((item) => item.id === id);
    if (existing) {
      existing.qty += 1;
    } else {
      state.cart.push({ id: id, qty: 1 });
    }
    saveJSON('pp_cart', state.cart);
    renderCart();
    bumpCartCount();
    openCart();
    showToast(product.name + ' added to your bag.');
  }

  function updateQty(id, delta) {
    const item = state.cart.find((i) => i.id === id);
    if (!item) return;
    item.qty += delta;
    if (item.qty <= 0) {
      state.cart = state.cart.filter((i) => i.id !== id);
      const p = getProduct(id);
      showToast((p ? p.name : 'Item') + ' removed from your bag.');
    }
    saveJSON('pp_cart', state.cart);
    renderCart();
  }

  function removeFromCart(id) {
    const p = getProduct(id);
    state.cart = state.cart.filter((i) => i.id !== id);
    saveJSON('pp_cart', state.cart);
    renderCart();
    showToast((p ? p.name : 'Item') + ' removed from your bag.');
  }

  function bumpCartCount() {
    cartCountEl.classList.remove('pop');
    // force reflow
    void cartCountEl.offsetWidth;
    cartCountEl.classList.add('pop');
  }

  // ----------------------------
  // Wishlist
  // ----------------------------
  function toggleWishlist(id) {
    const p = getProduct(id);
    const idx = state.wishlist.indexOf(id);
    if (idx === -1) {
      state.wishlist.push(id);
      showToast((p ? p.name : 'Item') + ' saved to your wishlist.');
    } else {
      state.wishlist.splice(idx, 1);
      showToast((p ? p.name : 'Item') + ' removed from wishlist.');
    }
    saveJSON('pp_wishlist', state.wishlist);
    syncWishlistButtons();
  }

  // ----------------------------
  // Cart drawer UI
  // ----------------------------
  function openCart() {
    cartOverlay.classList.add('open');
    cartDrawer.classList.add('open');
    cartOverlay.setAttribute('aria-hidden', 'false');
    cartDrawer.setAttribute('aria-hidden', 'false');
    document.body.classList.add('cart-open');
  }

  function closeCart() {
    cartOverlay.classList.remove('open');
    cartDrawer.classList.remove('open');
    cartOverlay.setAttribute('aria-hidden', 'true');
    cartDrawer.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('cart-open');
  }

  // ----------------------------
  // Mobile nav
  // ----------------------------
  const mainNav = $('main-nav');
  const navOverlay = $('nav-overlay');
  const mobileMenuToggle = $('mobile-menu-toggle');

  function openNav() {
    mainNav.classList.add('open');
    navOverlay.classList.add('open');
    mobileMenuToggle.setAttribute('aria-expanded', 'true');
    document.body.classList.add('nav-open');
  }
  function closeNav() {
    mainNav.classList.remove('open');
    navOverlay.classList.remove('open');
    mobileMenuToggle.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('nav-open');
  }

  // ----------------------------
  // Search
  // ----------------------------
  function openSearch() {
    searchBar.classList.add('open');
    searchBar.setAttribute('aria-hidden', 'false');
    $('search-toggle').setAttribute('aria-expanded', 'true');
    window.setTimeout(() => searchInput.focus(), 50);
  }
  function closeSearch() {
    searchBar.classList.remove('open');
    searchBar.setAttribute('aria-hidden', 'true');
    $('search-toggle').setAttribute('aria-expanded', 'false');
  }
  function toggleSearch() {
    if (searchBar.classList.contains('open')) closeSearch();
    else openSearch();
  }

  // ----------------------------
  // Modal
  // ----------------------------
  const modalOverlay = $('modal-overlay');
  const modalTitle = $('modal-title');
  const modalBody = $('modal-body');

  function openModal(title, contentHTML) {
    modalTitle.textContent = title;
    modalBody.innerHTML = contentHTML;
    modalOverlay.classList.add('open');
    modalOverlay.setAttribute('aria-hidden', 'false');
    document.body.classList.add('modal-open');
  }
  function closeModal() {
    modalOverlay.classList.remove('open');
    modalOverlay.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('modal-open');
  }

  function showPolicy(type) {
    if (type === 'privacy') {
      openModal('Privacy Policy', `
        <p>At Pearl Purse, we respect your privacy and are committed to protecting your personal information.</p>
        <h4>Information We Collect</h4>
        <p>We may collect your name, email address, phone number, and delivery details when you place an order or subscribe to our newsletter.</p>
        <h4>How We Use Your Information</h4>
        <p>Your information is used to process orders, respond to enquiries, and share updates about new collections and offers when you opt in.</p>
        <h4>Data Security</h4>
        <p>We take reasonable measures to keep your information safe. We do not sell your personal data to third parties.</p>
        <h4>Contact</h4>
        <p>For any privacy-related questions, please contact us at <a href="mailto:hello@pearlpurse.com" style="text-decoration:underline;">hello@pearlpurse.com</a>.</p>
      `);
    } else {
      openModal('Terms & Conditions', `
        <p>Welcome to Pearl Purse. By accessing this website, you agree to the following terms.</p>
        <h4>Products & Pricing</h4>
        <p>All prices are listed in INR. We strive to display accurate product details, but colours and textures may vary slightly due to screen settings.</p>
        <h4>Orders</h4>
        <p>Orders are subject to availability and confirmation. We reserve the right to refuse or cancel any order at our discretion.</p>
        <h4>Shipping</h4>
        <p>Complimentary shipping is available on orders above â‚¹999. Delivery timelines may vary by location.</p>
        <h4>Returns</h4>
        <p>If you are not fully satisfied with your purchase, please contact our support team within 7 days of delivery for assistance.</p>
        <h4>Contact</h4>
        <p>For support, reach us at <a href="mailto:hello@pearlpurse.com" style="text-decoration:underline;">hello@pearlpurse.com</a>.</p>
      `);
    }
  }

  function showCheckout() {
    if (state.cart.length === 0) {
      showToast('Your bag is empty. Add a piece to continue.');
      return;
    }
    const lines = state.cart.map((item) => {
      const p = getProduct(item.id);
      if (!p) return '';
      return `
        <div class="checkout-line">
          <span>${escapeHTML(p.name)} &times; ${item.qty}</span>
          <strong>${formatPrice(p.price * item.qty)}</strong>
        </div>
      `;
    }).join('');

    const total = cartSubtotal();
    const shipping = total >= 999 ? 0 : 99;
    const grand = total + shipping;

    openModal('Order Summary', `
      <div class="checkout-summary">
        ${lines}
        <div class="checkout-line">
          <span>Shipping</span>
          <strong>${shipping === 0 ? 'Complimentary' : formatPrice(shipping)}</strong>
        </div>
        <div class="checkout-total">
          <span>Total</span>
          <span>${formatPrice(grand)}</span>
        </div>
      </div>
      <div class="checkout-note">
        This is a demo storefront. Online payment is not enabled in this version. To place an order, please contact us on WhatsApp or email and weâ€™ll be happy to assist you.
      </div>
      <div style="margin-top:22px; display:flex; gap:12px; flex-wrap:wrap;">
        <a class="btn btn-primary" href="https://wa.me/919999999999?text=${encodeURIComponent('Hello Pearl Purse, I would like to place an order.')}" target="_blank" rel="noopener noreferrer">Order via WhatsApp</a>
        <button class="btn btn-ghost" id="checkout-close-btn" type="button">Continue Browsing</button>
      </div>
    `);

    const closeBtn = $('checkout-close-btn');
    if (closeBtn) closeBtn.addEventListener('click', closeModal);
  }


  // ----------------------------
  // Events
  // ----------------------------
  function bindEvents() {
    // Mobile nav
    mobileMenuToggle.addEventListener('click', openNav);
    $('mobile-nav-close').addEventListener('click', closeNav);
    navOverlay.addEventListener('click', () => {
      closeNav();
    });

    // Close nav when clicking nav links
    $$('.nav-link', mainNav).forEach((link) => {
      link.addEventListener('click', (e) => {
        const filter = link.getAttribute('data-filter');
        if (filter) {
          e.preventDefault();
          setFilter(filter);
          scrollToSection('new-arrivals');
        }
        closeNav();
      });
    });

    // Header scroll shadow
    window.addEventListener('scroll', onScroll, { passive: true });

    // Cart
    $('cart-trigger').addEventListener('click', openCart);
    $('cart-close').addEventListener('click', closeCart);
    cartOverlay.addEventListener('click', closeCart);
    $('continue-shopping').addEventListener('click', closeCart);
    $('checkout-btn').addEventListener('click', showCheckout);

    // Search
    $('search-toggle').addEventListener('click', toggleSearch);
    $('search-close').addEventListener('click', () => {
      searchInput.value = '';
      state.search = '';
      renderProducts();
      closeSearch();
    });
    searchInput.addEventListener('input', (e) => {
      state.search = e.target.value;
      renderProducts();
      if (state.search.trim().length > 0) {
        // gently bring products into view when searching from hero/top
        const rect = $('new-arrivals').getBoundingClientRect();
        const headerH = header.offsetHeight + 20;
        if (rect.top > window.innerHeight * 0.6) {
          window.scrollTo({ top: window.scrollY + rect.top - headerH, behavior: 'smooth' });
        }
      }
    });
    searchInput.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeSearch();
        $('search-toggle').focus();
      }
    });

    // Filter tabs
    $$('.filter-tab').forEach((tab) => {
      tab.addEventListener('click', () => {
        const f = tab.getAttribute('data-filter') || 'all';
        setFilter(f);
      });
    });

    // Category cards
    $$('.category-card[data-category]').forEach((card) => {
      card.addEventListener('click', (e) => {
        e.preventDefault();
        const cat = card.getAttribute('data-category');
        setFilter(cat);
        scrollToSection('new-arrivals');
      });
    });

    // Footer category links
    $$('.footer-links a[data-category]').forEach((link) => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        const cat = link.getAttribute('data-category');
        setFilter(cat);
        scrollToSection('new-arrivals');
      });
    });

    // Hero buttons
    $('hero-shop-btn').addEventListener('click', (e) => {
      e.preventDefault();
      setFilter('all');
      scrollToSection('new-arrivals');
    });
    $('hero-explore-btn').addEventListener('click', (e) => {
      e.preventDefault();
      setFilter('new');
      scrollToSection('new-arrivals');
    });

    // Product grid delegation (add to cart / wishlist / WhatsApp enquiry)
    document.addEventListener('click', (e) => {
      const addBtn = e.target.closest('[data-add-id]');
      if (addBtn) {
        const id = addBtn.getAttribute('data-add-id');
        addToCart(id);
        return;
      }

      const wishBtn = e.target.closest('[data-wishlist-id]');
      if (wishBtn) {
        const id = wishBtn.getAttribute('data-wishlist-id');
        toggleWishlist(id);
        return;
      }

      const waBtn = e.target.closest('.btn-wa-enquire');
      if (waBtn) {
        const waUrl = waBtn.getAttribute('data-wa-url');
        if (waUrl) window.open(waUrl, '_blank', 'noopener,noreferrer');
        return;
      }

      const dec = e.target.closest('[data-qty-dec]');
      if (dec) {
        updateQty(dec.getAttribute('data-qty-dec'), -1);
        return;
      }

      const inc = e.target.closest('[data-qty-inc]');
      if (inc) {
        updateQty(inc.getAttribute('data-qty-inc'), 1);
        return;
      }

      const remove = e.target.closest('[data-remove-id]');
      if (remove) {
        removeFromCart(remove.getAttribute('data-remove-id'));
        return;
      }
    });

    // Newsletter
    $('newsletter-form').addEventListener('submit', onNewsletterSubmit);

    // Modal
    $('modal-close').addEventListener('click', closeModal);
    modalOverlay.addEventListener('click', (e) => {
      if (e.target === modalOverlay) closeModal();
    });

    // Footer policy links
    $('privacy-link').addEventListener('click', (e) => { e.preventDefault(); showPolicy('privacy'); });
    $('terms-link').addEventListener('click', (e) => { e.preventDefault(); showPolicy('terms'); });

    // Back to top
    backToTop.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    // Global escape key
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeCart();
        closeModal();
        closeNav();
        closeSearch();
      }
    });

    // Smooth anchor fallback for in-page links (native smooth scroll is enabled via CSS)
    document.addEventListener('click', (e) => {
      const a = e.target.closest('a[href^="#"]');
      if (!a) return;
      const href = a.getAttribute('href');
      if (!href || href === '#') return;
      const target = document.querySelector(href);
      if (target) {
        // Let category/data-filter handlers manage their own cases
        if (a.hasAttribute('data-category') || a.id === 'hero-shop-btn' || a.id === 'hero-explore-btn') return;
        // For plain anchor links, allow default but ensure offset for sticky header
        e.preventDefault();
        closeNav();
        scrollToSection(target.id);
      }
    });
  }

  function setFilter(filter) {
    state.filter = filter || 'all';
    // Sync tabs
    $$('.filter-tab').forEach((tab) => {
      const f = tab.getAttribute('data-filter');
      tab.classList.toggle('active', f === state.filter);
    });
    renderProducts();
  }

  function scrollToSection(id) {
    const el = document.getElementById(id);
    if (!el) return;
    const headerH = header.offsetHeight;
    const top = el.getBoundingClientRect().top + window.scrollY - headerH - 16;
    window.scrollTo({ top: Math.max(top, 0), behavior: 'smooth' });
  }

  function onScroll() {
    const y = window.scrollY;
    header.classList.toggle('scrolled', y > 10);
    backToTop.classList.toggle('visible', y > 700);
  }

  function onNewsletterSubmit(e) {
    e.preventDefault();
    const input = $('newsletter-email');
    const msg = $('newsletter-message');
    const email = input.value.trim();
    const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

    msg.classList.remove('success', 'error');

    if (!email) {
      msg.textContent = 'Please enter your email address.';
      msg.classList.add('error');
      input.focus();
      return;
    }
    if (!valid) {
      msg.textContent = 'Please enter a valid email address.';
      msg.classList.add('error');
      input.focus();
      return;
    }

    // Simulate subscription (frontend-only)
    try {
      const list = loadJSON('pp_newsletter', []);
      if (!list.includes(email.toLowerCase())) {
        list.push(email.toLowerCase());
        saveJSON('pp_newsletter', list);
      }
    } catch (err) {
      // ignore
    }

    msg.textContent = 'Thank you for joining the Pearl Purse Club. You are on the list.';
    msg.classList.add('success');
    input.value = '';
    showToast('Welcome to the Pearl Purse Club.');
  }

  // ----------------------------
  // Init
  // ----------------------------
  function init() {
    renderProducts();
    renderBestsellers();
    renderCart();
    attachImageFallbacks(document);
    bindEvents();
    onScroll();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();

