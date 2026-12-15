'use client';

import { Fragment, useCallback, useEffect, useMemo, useState } from 'react';
import { useApi } from '@/components/useApi';

const STATUSES = [
  'Awaiting WhatsApp Confirmation',
  'Confirmed',
  'Processing',
  'Shipped',
  'Delivered',
  'Cancelled',
];
const PAYMENT = ['Pending', 'Paid', 'Refunded'];
const money = (value) => `₹${Math.floor(Number(value) || 0).toLocaleString('en-IN')}`;
const digits = (value) => String(value || '').replace(/\D/g, '');

function statusClass(status) {
  if (status === 'Confirmed' || status === 'Delivered') return 'pill success';
  if (status === 'Cancelled') return 'pill danger';
  if (status === 'Awaiting WhatsApp Confirmation') return 'pill info';
  return 'pill';
}

export default function OrdersPage() {
  const { request, loading, error } = useApi();
  const [orders, setOrders] = useState([]);
  const [expanded, setExpanded] = useState(null);
  const [filter, setFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [copied, setCopied] = useState('');

  const load = useCallback(async () => {
    try {
      const data = await request('/api/orders');
      setOrders(data.orders || []);
    } catch { /* handled */ }
  }, [request]);

  useEffect(() => { load(); }, [load]);

  async function update(id, patch) {
    try {
      await request(`/api/orders/${encodeURIComponent(id)}`, { method: 'PUT', body: patch });
      await load();
    } catch { /* handled */ }
  }

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders
      .filter((o) => filter === 'All' || o.status === filter)
      .filter((o) => !q || `${o.orderId} ${o.customerName} ${o.mobile} ${o.pincode}`.toLowerCase().includes(q))
      .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
  }, [orders, filter, search]);

  function whatsappLink(order) {
    const phone = digits(order.whatsapp || order.mobile || order.phone);
    if (!phone) return null;
    const message = `Hello ${order.customerName}, this is Pearl Purse regarding your order ${order.orderId} (${money(order.total)}). We are contacting you about delivery confirmation.`;
    return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
  }

  async function copyDetails(order) {
    const text = [
      `Order: ${order.orderId}`,
      `Name: ${order.customerName}`,
      `Mobile: ${order.mobile || order.phone || ''}`,
      `WhatsApp: ${order.whatsapp || order.mobile || ''}`,
      `Email: ${order.email || ''}`,
      `Address: ${order.houseNumber || ''}, ${order.street || ''}, ${order.area || ''}, ${order.city || ''}, ${order.state || ''} - ${order.pincode || ''}`,
      `Landmark: ${order.landmark || ''}`,
      `Items: ${(order.items || []).map((i) => `${i.name} x ${i.qty} @ ${money(i.salePrice ?? i.price)}`).join('; ')}`,
      `Subtotal: ${money(order.subtotal)}`,
      `Shipping: ${money(order.shipping)}`,
      `Total: ${money(order.total)}`,
      `Status: ${order.status}`,
      `WhatsApp Status: ${order.whatsappStatus || 'Awaiting Confirmation'}`,
    ].join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopied(order.id);
      window.setTimeout(() => setCopied(''), 1800);
    } catch {
      setCopied('');
    }
  }

  return (
    <div>
      {error ? <div className="form-error">{error}</div> : null}
      <div className="admin-actions-bar">
        <select className="admin-select" value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Filter orders by status">
          <option value="All">All Statuses</option>
          {STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
        <input
          className="admin-select"
          style={{ minWidth: '240px' }}
          value={search}
          placeholder="Search order, name, mobile, pincode"
          onChange={(e) => setSearch(e.target.value)}
          aria-label="Search orders"
        />
        <span className="muted">Showing {shown.length} of {orders.length}</span>
      </div>

      {shown.length === 0 ? <div className="panel"><p className="muted">No orders found.</p></div> : (
        <div className="panel table-scroll">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Order ID</th><th>Customer</th><th>Contact</th><th>Address</th><th>Total</th>
                <th>WhatsApp</th><th>Status</th><th>Date</th><th></th>
              </tr>
            </thead>
            <tbody>
              {shown.map((o) => {
                const wa = whatsappLink(o);
                return (
                  <Fragment key={o.id}>
                    <tr>
                      <td><strong>{o.orderId}</strong></td>
                      <td>{o.customerName}<br /><small>{o.email || '—'}</small></td>
                      <td>{o.mobile || o.phone || '—'}<br /><small>WA: {o.whatsapp || o.mobile || '—'}</small></td>
                      <td>{o.area || '—'}, {o.city || '—'}<br /><small>{o.pincode || '—'}</small></td>
                      <td>{money(o.total)}</td>
                      <td><span className="pill info">{o.whatsappStatus || 'Awaiting Confirmation'}</span></td>
                      <td>
                        <select className="mini-select" value={o.status || 'Awaiting WhatsApp Confirmation'} onChange={(e) => update(o.id, { status: e.target.value })}>
                          {STATUSES.map((s) => <option key={s}>{s}</option>)}
                        </select>
                        <select className="mini-select" style={{ marginTop: '5px' }} value={o.paymentStatus || 'Pending'} onChange={(e) => update(o.id, { paymentStatus: e.target.value })}>
                          {PAYMENT.map((s) => <option key={s}>{s}</option>)}
                        </select>
                      </td>
                      <td>{o.createdAt ? new Date(o.createdAt).toLocaleDateString('en-IN') : '—'}</td>
                      <td className="row-actions">
                        <button className="mini-btn" onClick={() => setExpanded(expanded === o.id ? null : o.id)}>{expanded === o.id ? 'Hide' : 'View'}</button>
                      </td>
                    </tr>
                    {expanded === o.id ? (
                      <tr>
                        <td colSpan="9" className="order-detail">
                          <div className="order-detail-grid">
                            <div>
                              <h4>Customer &amp; Contact</h4>
                              <p>{o.customerName}</p>
                              <p>Mobile: {o.mobile || o.phone || '—'}</p>
                              <p>WhatsApp: {o.whatsapp || o.mobile || '—'}</p>
                              <p>Email: {o.email || '—'}</p>
                              <p>Status: <span className={statusClass(o.status)}>{o.status}</span></p>
                            </div>
                            <div>
                              <h4>Delivery Address</h4>
                              <p>House/Flat: {o.houseNumber || '—'}</p>
                              <p>Street: {o.street || '—'}</p>
                              <p>Area: {o.area || '—'}</p>
                              <p>{o.city || '—'}, {o.state || '—'} — {o.pincode || '—'}</p>
                              <p>Landmark: {o.landmark || '—'}</p>
                            </div>
                            <div>
                              <h4>Items &amp; Totals</h4>
                              {(o.items || []).map((it, index) => (
                                <p key={`${it.id}-${index}`}>
                                  {it.name} × {it.qty} — {money(it.salePrice ?? it.price)} each = {money((it.salePrice ?? it.price) * it.qty)}
                                </p>
                              ))}
                              <p>Subtotal: {money(o.subtotal)}</p>
                              <p>Shipping: {money(o.shipping)}</p>
                              <p><strong>Total: {money(o.total)}</strong></p>
                              <p>Payment: {o.paymentMethod || 'Cash on Delivery'} ({o.paymentStatus || 'Pending'})</p>
                              {o.notes ? <p>Notes: {o.notes}</p> : null}
                            </div>
                          </div>
                          <div className="order-history">
                            <p>Created: {o.createdAt ? new Date(o.createdAt).toLocaleString('en-IN') : '—'}</p>
                            <p>Last updated: {o.updatedAt ? new Date(o.updatedAt).toLocaleString('en-IN') : '—'}</p>
                            {o.confirmedAt ? <p>Confirmed: {new Date(o.confirmedAt).toLocaleString('en-IN')}</p> : null}
                            <p>WhatsApp status: {o.whatsappStatus || 'Awaiting Confirmation'} — admin must confirm manually after the customer sends the message.</p>
                          </div>
                          <div className="order-actions">
                            {wa ? <a className="mini-btn" href={wa} target="_blank" rel="noreferrer">Contact on WhatsApp</a> : null}
                            <button className="mini-btn" onClick={() => copyDetails(o)}>{copied === o.id ? 'Copied!' : 'Copy Customer Details'}</button>
                            <button className="mini-btn danger" onClick={() => update(o.id, { status: 'Cancelled' })}>Cancel Order</button>
                          </div>
                        </td>
                      </tr>
                    ) : null}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {loading ? <p className="muted">Loading…</p> : null}
    </div>
  );
}
