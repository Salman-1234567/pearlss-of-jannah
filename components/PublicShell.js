'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { formatINR, salePrice, useCart } from './CartContext';

const NAV = [
  { label: 'Home', href: '/', anchor: true },
  { label: 'Shop All', href: '/#new-arrivals', anchor: true },
  { label: 'New Arrivals', href: '/#new-arrivals', anchor: true },
  { label: 'Best Sellers', href: '/#best-sellers', anchor: true },
  { label: 'About Us', href: '/#about', anchor: true },
  { label: 'Contact', href: '/#contact', anchor: true },
];

function WhatsAppIcon({ size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2 22l5.28-1.38a9.9 9.9 0 0 0 4.76 1.21c5.46 0 9.91-4.45 9.91-9.91C21.96 6.45 17.5 2 12.04 2zm0 18.15c-1.48 0-2.93-.4-4.2-1.15l-.3-.18-3.13.82.84-3.05-.2-.31a8.25 8.25 0 0 1-1.27-4.42c0-4.56 3.71-8.27 8.27-8.27 2.21 0 4.29.86 5.85 2.42a8.23 8.23 0 0 1 2.42 5.85c0 4.56-3.71 8.27-8.28 8.27zm4.54-6.2c-.25-.12-1.47-.72-1.7-.81-.23-.08-.4-.12-.56.12-.17.25-.65.81-.8.98-.14.17-.29.19-.53.06-.25-.12-1.04-.38-1.99-1.23-.74-.66-1.24-1.47-1.38-1.72-.14-.25-.02-.38.11-.5.11-.11.25-.29.37-.43.13-.15.17-.25.25-.42.08-.16.04-.31-.02-.43-.06-.12-.56-1.36-.77-1.86-.2-.49-.41-.42-.56-.43h-.48c-.17 0-.43.06-.66.31-.23.25-.87.85-.87 2.08s.89 2.41 1.02 2.58c.12.16 1.75 2.67 4.24 3.74.59.26 1.05.42 1.41.53.59.19 1.13.16 1.55.1.47-.07 1.47-.6 1.68-1.18.21-.58.21-1.08.15-1.18-.06-.11-.23-.17-.48-.29z" />
    </svg>
  );
}

export default function PublicShell({ children }) {
  const cart = useCart();
  const [navOpen, setNavOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');

  useEffect(() => {
    document.body.classList.toggle('nav-open', navOpen);
    document.body.classList.toggle('cart-open', cart.cartOpen);
    return () => document.body.classList.remove('nav-open', 'cart-open');
  }, [navOpen, cart.cartOpen]);

  useEffect(() => {
    function onKey(e) {
      if (e.key === 'Escape') {
        setNavOpen(false);
        setSearchOpen(false);
        cart.closeCart();
      }
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [cart]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return cart.products.filter((p) => (
      `${p.name} ${p.categoryLabel || p.category || ''} ${p.description || ''}`.toLowerCase().includes(q)
    )).slice(0, 6);
  }, [query, cart.products]);

  const settings = cart.settings || {};
  const wa = settings.whatsappSettings || {};
  const whatsappHref = wa.number
    ? `https://wa.me/${String(wa.number).replace(/\D/g, '')}`
    : (settings.whatsapp || 'https://wa.me/919999999999');

  return (
    <div className="public-site">
      <div className="public-announcement">
        Complimentary shipping on orders above {formatINR(settings.shipping?.freeAbove ?? 999)}
      </div>

      <header className="site-header" id="site-header">
        <div className="container nav-wrap">
          <button
            className="icon-btn mobile-menu-toggle"
            aria-label="Open menu"
            aria-expanded={navOpen}
            onClick={() => setNavOpen(true)}
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><line x1="3" y1="7" x2="21" y2="7" /><line x1="3" y1="12" x2="21" y2="12" /><line x1="3" y1="17" x2="21" y2="17" /></svg>
          </button>

          <Link href="/" className="brand" aria-label="Pearl Purse home">
            <span className="brand-mark">{settings.logoText || 'PEARL'}</span>
            <span className="brand-sub">{settings.logoSubtext || 'PURSE'}</span>
          </Link>

          <nav className={`main-nav${navOpen ? ' open' : ''}`} id="main-nav" aria-label="Primary navigation">
            <button className="mobile-nav-close" aria-label="Close menu" onClick={() => setNavOpen(false)}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><line x1="6" y1="6" x2="18" y2="18" /><line x1="18" y1="6" x2="6" y2="18" /></svg>
            </button>
            {NAV.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                className="nav-link"
                onClick={() => setNavOpen(false)}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="nav-actions">
            <div className="nav-search-wrap">
              <input
                className="nav-search-input"
                type="search"
                value={query}
                placeholder="Search handbags..."
                aria-label="Search products"
                onFocus={() => setSearchOpen(true)}
                onChange={(e) => { setQuery(e.target.value); setSearchOpen(true); }}
                onKeyDown={(e) => { if (e.key === 'Escape') setSearchOpen(false); }}
              />
              {searchOpen && query.trim() ? (
                <div className="search-results">
                  {results.length ? results.map((p) => (
                    <Link className="search-result" key={p.id} href={`/product/${p.slug || p.id}`} onClick={() => { setSearchOpen(false); setQuery(''); }}>
                      <img src={p.image || ''} alt="" />
                      <strong>{p.name}</strong>
                      <span>{formatINR(salePrice(p))}</span>
                    </Link>
                  )) : <div className="search-result"><strong>No pieces found</strong></div>}
                </div>
              ) : null}
            </div>
            <button className="icon-btn cart-trigger" aria-label="Open cart" onClick={cart.openCart}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M6 8V6a6 6 0 1 1 12 0v2" /><path d="M3 8h18l-1 13H4L3 8z" /></svg>
              <span className={`cart-count${cart.count === 0 ? ' empty' : ''}`} id="cart-count">{cart.count}</span>
            </button>
          </div>
        </div>
      </header>
      <div className={`nav-overlay${navOpen ? ' open' : ''}`} onClick={() => setNavOpen(false)} aria-hidden="true" />

      <main>{children}</main>

      <footer className="site-footer public-footer" id="contact">
        <div className="container footer-grid">
          <div className="footer-brand">
            <div className="footer-logo">
              <span className="brand-mark">{settings.logoText || 'PEARL'}</span>
              <span className="brand-sub">{settings.logoSubtext || 'PURSE'}</span>
            </div>
            <p className="footer-tagline">{settings.tagline || 'Elegance in every carry. Premium handbags crafted for the modern woman.'}</p>
            <div className="footer-socials">
              {settings.instagram ? <a className="social-link" href={settings.instagram} target="_blank" rel="noreferrer" aria-label="Instagram">IG</a> : null}
              <a className="social-link" href={whatsappHref} target="_blank" rel="noreferrer" aria-label="WhatsApp"><WhatsAppIcon /></a>
            </div>
          </div>
          <div className="footer-col">
            <h4 className="footer-heading">Quick Links</h4>
            <ul className="footer-links">
              <li><Link href="/">Home</Link></li>
              <li><Link href="/#new-arrivals">Shop All</Link></li>
              <li><Link href="/#best-sellers">Best Sellers</Link></li>
              <li><Link href="/#about">About Us</Link></li>
              <li><Link href="/checkout">Checkout</Link></li>
            </ul>
          </div>
          <div className="footer-col">
            <h4 className="footer-heading">Help</h4>
            <ul className="footer-links">
              <li><Link href="/#contact">Contact</Link></li>
              <li><a href={whatsappHref} target="_blank" rel="noreferrer">Order on WhatsApp</a></li>
              <li><Link href="/admin/login">Admin</Link></li>
            </ul>
          </div>
          <div className="footer-col">
            <h4 className="footer-heading">Contact</h4>
            <ul className="footer-contact">
              {settings.contactEmail ? <li><span className="contact-label">Email</span><a href={`mailto:${settings.contactEmail}`}>{settings.contactEmail}</a></li> : null}
              {settings.contactPhone ? <li><span className="contact-label">Phone</span><a href={`tel:${String(settings.contactPhone).replace(/\s/g, '')}`}>{settings.contactPhone}</a></li> : null}
              {settings.businessHours ? <li><span className="contact-label">Hours</span><span>{settings.businessHours}</span></li> : null}
            </ul>
          </div>
        </div>
        <div className="container footer-bottom">
          <p className="copyright">© {new Date().getFullYear()} Pearl Purse. All rights reserved.</p>
          <div className="footer-bottom-links"><span>Premium handbags · Cash on Delivery · WhatsApp orders</span></div>
        </div>
      </footer>

      <div className={`cart-overlay${cart.cartOpen ? ' open' : ''}`} onClick={cart.closeCart} aria-hidden="true" />
      <aside className={`cart-drawer${cart.cartOpen ? ' open' : ''}`} aria-label="Shopping cart" aria-hidden={!cart.cartOpen}>
        <div className="cart-header">
          <h3 className="cart-title">Your Bag</h3>
          <button className="icon-btn" aria-label="Close cart" onClick={cart.closeCart}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><line x1="6" y1="6" x2="18" y2="18" /><line x1="18" y1="6" x2="6" y2="18" /></svg>
          </button>
        </div>
        <div className="cart-body">
          {!cart.enrichedItems.length ? (
            <div className="cart-empty">
              <div className="cart-empty-icon" aria-hidden="true"><svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1"><path d="M6 8V6a6 6 0 1 1 12 0v2" /><path d="M3 8h18l-1 13H4L3 8z" /></svg></div>
              <h4 className="cart-empty-title">Your bag is empty</h4>
              <p className="cart-empty-text">Discover something beautiful and make it yours.</p>
              <Link href="/#new-arrivals" className="btn btn-primary" onClick={cart.closeCart}>Shop the Collection</Link>
            </div>
          ) : cart.enrichedItems.map((item) => (
            <div className="cart-item" key={item.id}>
              <img className="cart-item-img" src={item.product.image || ''} alt={item.product.name || ''} />
              <div className="cart-item-info">
                <div className="cart-item-top">
                  <h4 className="cart-item-name">{item.product.name}</h4>
                  <button className="cart-item-remove" aria-label="Remove item" onClick={() => cart.removeItem(item.id)}>×</button>
                </div>
                <p className="cart-item-meta">{item.product.categoryLabel || item.product.category}</p>
                <div className="cart-item-bottom">
                  <div className="qty-control">
                    <button className="qty-btn" aria-label="Decrease quantity" onClick={() => cart.updateQty(item.id, -1)}>−</button>
                    <span className="qty-value">{item.qty}</span>
                    <button className="qty-btn" aria-label="Increase quantity" onClick={() => cart.updateQty(item.id, 1)}>+</button>
                  </div>
                  <span className="cart-item-price">{formatINR(item.lineTotal)}</span>
                </div>
                {item.original > item.price ? <p className="cart-item-meta"><s>{formatINR(item.original)}</s> · {formatINR(item.price)} each</p> : null}
              </div>
            </div>
          ))}
        </div>
        <div className="cart-footer">
          <div className="cart-summary-row"><span>Subtotal</span><strong>{formatINR(cart.subtotal)}</strong></div>
          <div className="cart-summary-row"><span>Shipping</span><strong>{cart.shipping === 0 ? 'Complimentary' : formatINR(cart.shipping)}</strong></div>
          <div className="cart-summary-row cart-grand-total"><span>Grand Total</span><strong>{formatINR(cart.total)}</strong></div>
          <p className="cart-note">Final availability and price are verified before your WhatsApp order is prepared.</p>
          <Link href="/checkout" className="btn btn-primary btn-full" onClick={cart.closeCart}>Proceed to Checkout</Link>
          <button className="btn btn-ghost btn-full" onClick={cart.closeCart}>Continue Shopping</button>
        </div>
      </aside>

      <div className={`toast${cart.toast ? ' show' : ''}`} role="status" aria-live="polite">{cart.toast}</div>
    </div>
  );
}
