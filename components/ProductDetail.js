'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import PublicShell from './PublicShell';
import { discountPercent, formatINR, regularPrice, salePrice, useCart } from './CartContext';
import { getWhatsAppSettings, getWhatsAppUrl } from '@/lib/whatsapp';

const FALLBACK = 'data:image/svg+xml;utf8,' + encodeURIComponent(`
  <svg xmlns="http://www.w3.org/2000/svg" width="900" height="1125" viewBox="0 0 900 1125">
    <rect width="900" height="1125" fill="#181715"/>
    <g fill="none" stroke="#c9a86f" stroke-width="3">
      <path d="M300 470h300a34 34 0 0 1 34 34v190a46 46 0 0 1-46 46H312a46 46 0 0 1-46-46V504a34 34 0 0 1 34-34z"/>
      <path d="M365 470v-42a60 60 0 0 1 120 0v42"/>
    </g>
    <text x="450" y="830" font-family="Georgia,serif" font-size="38" fill="#eee6d8" text-anchor="middle" letter-spacing="8">PEARL PURSE</text>
  </svg>`);

function safeImage(src) {
  return src || FALLBACK;
}

export default function ProductDetail({ product }) {
  const router = useRouter();
  const cart = useCart();
  const [qty, setQty] = useState(1);
  const images = useMemo(() => {
    const list = Array.isArray(product.images) && product.images.length ? product.images : [product.image];
    return list.filter(Boolean).map(safeImage);
  }, [product]);
  const [active, setActive] = useState(0);

  const price = salePrice(product);
  const regular = regularPrice(product);
  const discount = discountPercent(product);
  const stock = Number(product.stock);
  const inStock = Number.isFinite(stock) ? stock > 0 : true;
  const maxQty = Number.isFinite(stock) ? Math.max(1, stock) : 20;

  const related = cart.products
    .filter((p) => String(p.id) !== String(product.id) && (p.category === product.category || p.isBestseller))
    .slice(0, 4);

  function add() {
    cart.addToCart(product, qty);
  }

  function buyNow() {
    cart.addToCart(product, qty);
    router.push('/checkout');
  }

  function orderWhatsApp() {
    const wa = getWhatsAppSettings(cart.settings || {});
    const message = `Hello Pearl Purse! I would like to order ${product.name} (Quantity: ${qty}, Price: ${formatINR(price)}). Please share availability and delivery details.`;
    const url = getWhatsAppUrl(wa.number, message);
    if (url) window.open(url, '_blank', 'noopener,noreferrer');
    else cart.notify('WhatsApp is not configured yet. Please contact the store directly.');
  }

  return (
    <PublicShell>
      <div className="detail-page">
        <div className="container">
          <nav className="breadcrumb" aria-label="Breadcrumb">
            <Link href="/">Home</Link><span>/</span>
            <Link href="/#new-arrivals">Shop</Link><span>/</span>
            <span>{product.name}</span>
          </nav>

          <div className="detail-layout">
            <div className="detail-media">
              <img
                className="detail-main-image"
                src={images[active] || FALLBACK}
                alt={product.alt || product.name}
                onError={(e) => { e.currentTarget.src = FALLBACK; }}
              />
              {images.length > 1 ? (
                <div className="detail-thumbs" aria-label="Product images">
                  {images.map((src, i) => (
                    <button
                      type="button"
                      key={`${src}-${i}`}
                      className={`detail-thumb${i === active ? ' active' : ''}`}
                      aria-label={`View image ${i + 1}`}
                      aria-pressed={i === active}
                      onClick={() => setActive(i)}
                    >
                      <img src={src} alt="" onError={(e) => { e.currentTarget.src = FALLBACK; }} />
                    </button>
                  ))}
                </div>
              ) : null}
            </div>

            <div className="detail-info">
              <p className="detail-category">{product.categoryLabel || product.category}</p>
              <h1 className="detail-title">{product.name}</h1>
              <div className="detail-price-row">
                <span className="detail-price">{formatINR(price)}</span>
                {regular > price ? <span className="detail-original">{formatINR(regular)}</span> : null}
                {discount > 0 ? <span className="detail-discount">{discount}% Off</span> : null}
              </div>
              <p className="detail-description">{product.description || 'A thoughtfully curated piece from the Pearl Purse collection.'}</p>
              <p className={`availability${inStock ? '' : ' out'}`}>
                {inStock ? `Available — ${stock} in stock` : 'Out of stock'}
              </p>

              <div className="detail-controls">
                <div className="qty-picker" aria-label="Quantity">
                  <button type="button" aria-label="Decrease quantity" onClick={() => setQty((q) => Math.max(1, q - 1))}>−</button>
                  <span>{qty}</span>
                  <button type="button" aria-label="Increase quantity" onClick={() => setQty((q) => Math.min(maxQty, q + 1))}>+</button>
                </div>
                <button type="button" className="btn btn-primary" onClick={add} disabled={!inStock}>
                  {inStock ? 'Add to Cart' : 'Out of Stock'}
                </button>
                <button type="button" className="btn btn-outline-light" onClick={buyNow} disabled={!inStock}>Buy Now</button>
              </div>

              <div className="detail-secondary-actions">
                <button type="button" onClick={orderWhatsApp}>Order on WhatsApp →</button>
                <button type="button" onClick={cart.openCart}>View Bag ({cart.count})</button>
              </div>

              <div className="detail-meta">
                {product.sku ? <p><strong>SKU:</strong> {product.sku}</p> : null}
                <p><strong>Payment:</strong> Cash on Delivery · Order confirmed on WhatsApp</p>
                <p><strong>Shipping:</strong> {formatINR(cart.settings?.shipping?.freeAbove ?? 999)} and above complimentary, otherwise {formatINR(cart.settings?.shipping?.charge ?? 99)}</p>
              </div>
            </div>
          </div>

          {related.length ? (
            <section className="related-section">
              <div className="section-heading">
                <p className="eyebrow">You May Also Like</p>
                <h2 className="section-title">More from the Collection</h2>
              </div>
              <div className="product-grid">
                {related.map((p) => (
                  <article className="product-card" key={p.id}>
                    <div className="product-media">
                      <a className="product-media-link" href={`/product/${p.slug || p.id}`}>
                        <img src={safeImage(p.image)} alt={p.name} loading="lazy" />
                      </a>
                      {discountPercent(p) > 0 ? <span className="discount-chip">{discountPercent(p)}% Off</span> : null}
                      <span className="product-card-arrow" aria-hidden="true">→</span>
                    </div>
                    <div className="product-info">
                      <p className="product-category">{p.categoryLabel || p.category}</p>
                      <h3 className="product-name"><Link href={`/product/${p.slug || p.id}`}>{p.name}</Link></h3>
                      <div className="product-price-row">
                        <span className="product-price">{formatINR(salePrice(p))}</span>
                        {regularPrice(p) > salePrice(p) ? <span className="product-original">{formatINR(regularPrice(p))}</span> : null}
                      </div>
                      <div className="product-actions">
                        <button type="button" className="btn-add-cart" onClick={() => cart.addToCart(p)} disabled={Number(p.stock) <= 0}>Add to Cart</button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          ) : null}
        </div>
      </div>
    </PublicShell>
  );
}
