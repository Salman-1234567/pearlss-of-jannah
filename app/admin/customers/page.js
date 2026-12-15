'use client';

import { useEffect, useState } from 'react';
import { useApi } from '@/components/useApi';

export default function CustomersPage() {
  const { request, error } = useApi();
  const [customers, setCustomers] = useState([]);

  useEffect(() => {
    request('/api/customers').then((d) => setCustomers(d.customers || [])).catch(() => {});
  }, [request]);

  return (
    <div>
      {error ? <div className="form-error">{error}</div> : null}
      {customers.length === 0 ? <div className="panel"><p className="muted">No customers yet. Customers are created automatically when an order is placed.</p></div> : (
        <div className="panel table-scroll">
          <table className="admin-table">
            <thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Total Orders</th><th>Total Spending</th><th>History</th></tr></thead>
            <tbody>
              {customers.map((c) => (
                <tr key={c.id}>
                  <td>{c.name}</td>
                  <td>{c.email}</td>
                  <td>{c.phone}</td>
                  <td>{c.totalOrders}</td>
                  <td>₹{Number(c.totalSpending || 0).toLocaleString('en-IN')}</td>
                  <td>
                    <details>
                      <summary className="mini-btn">View</summary>
                      <div className="order-history">
                        {(c.orders || []).map((o) => (
                          <p key={o.id}>{o.orderId} — ₹{Number(o.total || 0).toLocaleString('en-IN')} — {o.status}</p>
                        ))}
                      </div>
                    </details>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
