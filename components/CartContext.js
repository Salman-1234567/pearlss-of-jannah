'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const CartContext = createContext(null);

export const CART_KEY = 'pp_cart';

export function formatINR(value) {
  const n = Number(value) || 0;
  return `₹${Math.floor(n).toLocaleString('en-IN')}`;
}

export function salePrice(product) {
  if (!product) return 0;
  const regular = Number(product.regularPrice ?? product.originalPrice ?? product.price) || 0;
  const sale = Number(product.salePrice) || 0;
  if (sale > 0 && sale < regular) return sale;
  return Number(product.price) || regular;
}

export function regularPrice(product) {
  if (!product) return 0;
  return Number(product.regularPrice ?? product.originalPrice ?? product.price) || 0;
}

export function discountPercent(product) {
  const regular = regularPrice(product);
  const sale = salePrice(product);
  if (!regular || sale >= regular) return 0;
  return Math.round(((regular - sale) / regular) * 100);
}

export function CartProvider({ children }) {
  const [items, setItems] = useState([]);
  const [products, setProducts] = useState([]);
  const [settings, setSettings] = useState({ shipping: { freeAbove: 999, charge: 99 } });
  const [cartOpen, setCartOpen] = useState(false);
  const [toast, setToast] = useState('');
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let stored = [];
    try {
      const raw = localStorage.getItem(CART_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      if (Array.isArray(parsed)) stored = parsed;
    } catch { /* ignore corrupt cart */ }
    setItems(stored);
    setReady(true);
  }, []);

  const reload = useCallback(async () => {
    try {
      const [p, s] = await Promise.all([
        fetch('/api/products', { cache: 'no-store' }).then((r) => r.json()),
        fetch('/api/public-settings', { cache: 'no-store' }).then((r) => r.json()),
      ]);
      if (p.ok) setProducts(p.products || []);
      if (s.ok) setSettings(s.settings || {});
    } catch { /* keep existing state */ }
  }, []);

  useEffect(() => { reload(); }, [reload]);

  useEffect(() => {
    if (!ready) return;
    try { localStorage.setItem(CART_KEY, JSON.stringify(items)); } catch { /* ignore */ }
  }, [items, ready]);

  const notify = useCallback((message) => {
    setToast(message);
    window.clearTimeout(notify._timer);
    notify._timer = window.setTimeout(() => setToast(''), 2800);
  }, []);

  const addToCart = useCallback((product, qty = 1) => {
    if (!product) return;
    const amount = Math.max(1, Math.floor(Number(qty) || 1));
    const stock = Number(product.stock);
    if (Number.isFinite(stock) && stock <= 0) {
      notify('This piece is currently out of stock.');
      return;
    }
    setItems((current) => {
      const existing = current.find((i) => String(i.id) === String(product.id));
      if (existing) {
        const nextQty = existing.qty + amount;
        if (Number.isFinite(stock) && nextQty > stock) {
          notify('Maximum available quantity reached.');
          return current;
        }
        return current.map((i) => (String(i.id) === String(product.id) ? { ...i, qty: nextQty } : i));
      }
      return [...current, { id: product.id, qty: amount }];
    });
    notify(`${product.name} added to your bag.`);
  }, [notify]);

  const updateQty = useCallback((id, delta) => {
    setItems((current) => current
      .map((i) => (String(i.id) === String(id) ? { ...i, qty: i.qty + delta } : i))
      .filter((i) => i.qty > 0));
  }, []);

  const removeItem = useCallback((id) => {
    setItems((current) => current.filter((i) => String(i.id) !== String(id)));
    notify('Item removed from your bag.');
  }, [notify]);

  const clearCart = useCallback(() => setItems([]), []);

  const enrichedItems = useMemo(() => items.map((item) => {
    const product = products.find((p) => String(p.id) === String(item.id));
    if (!product) return null;
    return {
      ...item,
      product,
      price: salePrice(product),
      original: regularPrice(product),
      lineTotal: salePrice(product) * item.qty,
    };
  }).filter(Boolean), [items, products]);

  const count = useMemo(() => items.reduce((sum, i) => sum + Math.max(0, Number(i.qty) || 0), 0), [items]);
  const subtotal = useMemo(() => enrichedItems.reduce((sum, i) => sum + i.lineTotal, 0), [enrichedItems]);
  const shippingConfig = settings.shipping || {};
  const freeAbove = Number(shippingConfig.freeAbove ?? 999);
  const shipping = count === 0 || subtotal >= freeAbove ? 0 : Math.max(0, Number(shippingConfig.charge ?? 99));
  const total = subtotal + shipping;

  const value = useMemo(() => ({
    items,
    enrichedItems,
    products,
    settings,
    count,
    subtotal,
    shipping,
    total,
    cartOpen,
    toast,
    ready,
    addToCart,
    updateQty,
    removeItem,
    clearCart,
    openCart: () => setCartOpen(true),
    closeCart: () => setCartOpen(false),
    notify,
    reload,
  }), [items, enrichedItems, products, settings, count, subtotal, shipping, total, cartOpen, toast, ready, addToCart, updateQty, removeItem, clearCart, notify, reload]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside CartProvider');
  return ctx;
}
