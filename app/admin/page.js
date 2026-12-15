'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useApi } from '@/components/useApi';

const money = (value) => `₹${Math.floor(Number(value) || 0).toLocaleString('en-IN')}`;

export default function DashboardPage() {
  const { request, loading, error } = useApi();
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [customers, setCustomers] = useState([]);

  const load = useCallback(async () => {
    try {
      const [p, o, c] = await Promise.all([
        request('/api/products?includeDisabled=true'),
        request('/api/orders'),
        request('/api/customers'),
      ]);
      setProducts(p.products || []);
      setOrders(o.orders || []);
      setCustomers(c.customers || []);
    } catch { /* handled in hook */ }
  }, [request]);

  useEffect(() => { load(); }, [load]);

  const activeProducts = products.filter((p) => p.enabled !== false).length;
  const awaiting = orders.filter((o) => o.status === 'Awaiting WhatsApp Confirmation').length;
  const confirmed = orders.filter((o) => o.status === 'Confirmed' || o.status === 'Processing' || o.status === 'Shipped' || o.status === 'Delivered').length;
  const confirmedRevenue = orders
    .filter((o) => ['Confirmed', 'Processing', 'Shipped', 'Delivered'].includes(o.status))
    .reduce((sum, o) => sum + (Number(o.total) || 0), 0);
  const recent = [...orders].sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)).slice(0, 8);
  const best = products.filter((p) => p.isBestseller).slice(0, 5);

  function pill(status) {
    if (status === 'Confirmed' || status === 'Delivered') return 'pill success';
    if (status === 'Cancelled') return 'pill danger';
    if (status === 'Awaiting WhatsApp Confirmation') return 'pill info';
    return 'pill';
  }

  return (
    <div>
      {error ? <div className="form-error">{error}</div> : null}
      <div className="stat-grid">
        <div className="stat-card"><span>Total Products</span><strong>{products.length}</strong></div>
        <div className="stat-card"><span>Active Products</span><strong>{activeProducts}</strong></div>
        <div className="stat-card"><span>Total Orders</span><strong>{orders.length}</strong></div>
        <div className="stat-card"><span>Awaiting WhatsApp</span><strong>{awaiting}</strong></div>
        <div className="stat-card"><span>Confirmed Orders</span><strong>{confirmed}</strong></div>
        <div className="stat-card"><span>Confirmed Revenue</span><strong>{money(confirmedRevenue)}</strong></div>
      </div>

      <div className="admin-actions-bar">
        <Link href="/admin/products" className="primary-btn">+ Add Product</Link>
        <Link href="/admin/orders" className="mini-btn">Review Orders</Link>
        <Link href="/admin/media" className="mini-btn">Upload Images</Link>
        <Link href="/admin/whatsapp" className="mini-btn">WhatsApp Settings</Link>
      </div>

      <div className="admin-grid-2">
        <section className="panel">
          <h2>Recent Orders</h2>
          {recent.length === 0 ? <p className="muted">No orders yet. WhatsApp orders will appear here.</p> : (
            <div className="table-scroll">
              <table className="admin-table">
                <thead><tr><th>Order</th><th>Customer</th><th>Total</th><th>Status</th><th>Date</th></tr></thead>
                <tbody>
                  {recent.map((o) => (
                    <tr key={o.id}>
                      <td><strong>{o.orderId}</strong></td>
                      <td>{o.customerName}<br /><small>{o.mobile}</small></td>
                      <td>{money(o.total)}</td>
                      <td><span className={pill(o.status)}>{o.status}</span></td>
                      <td>{o.createdAt ? new Date(o.createdAt).toLocaleDateString('en-IN') : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="panel">
          <h2>Best Sellers</h2>
          {best.length === 0 ? <p className="muted">No best sellers marked.</p> : (
            <ul className="simple-list">
              {best.map((p) => (
                <li key={p.id}>
                  <span>{p.name}</span>
                  <strong>{money(p.salePrice ?? p.price)}</strong>
                </li>
              ))}
            </ul>
          )}
          <p className="muted" style={{ marginTop: '18px' }}>{customers.length} customer records saved from orders.</p>
        </section>
      </div>
      {loading ? <p className="muted">Loading…</p> : null}
    </div>
  );
}
