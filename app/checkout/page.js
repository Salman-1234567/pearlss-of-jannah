'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import PublicShell from '@/components/PublicShell';
import { formatINR, regularPrice, salePrice, useCart } from '@/components/CartContext';

const EMPTY_FORM = {
  customerName: '',
  mobile: '',
  whatsapp: '',
  email: '',
  houseNumber: '',
  street: '',
  area: '',
  city: '',
  state: '',
  pincode: '',
  landmark: '',
  notes: '',
};

function normalizeMobile(value) {
  let digits = String(value || '').replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) digits = digits.slice(2);
  return digits;
}

function validate(form, itemCount) {
  const errors = {};
  if (!form.customerName.trim()) errors.customerName = 'Enter your full name.';
  if (!/^\d{10}$/.test(normalizeMobile(form.mobile))) errors.mobile = 'Enter a valid 10-digit mobile number.';
  if (form.whatsapp && !/^\d{10}$/.test(normalizeMobile(form.whatsapp))) errors.whatsapp = 'Enter a valid 10-digit WhatsApp number.';
  if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) errors.email = 'Enter a valid email address.';
  ['houseNumber', 'street', 'area', 'city', 'state'].forEach((key) => {
    if (!form[key].trim()) errors[key] = 'This field is required.';
  });
  if (!/^\d{6}$/.test(String(form.pincode).replace(/\D/g, ''))) errors.pincode = 'Enter a valid 6-digit pincode.';
  if (!itemCount) errors.items = 'Your cart is empty.';
  return errors;
}

function Field({ label, name, value, onChange, error, required, type = 'text', className = '', placeholder }) {
  return (
    <label className={`checkout-label${className ? ` ${className}` : ''}`}>
      <span>{label}{required ? ' *' : ''}</span>
      <input
        type={type}
        name={name}
        value={value}
        placeholder={placeholder}
        autoComplete={name === 'customerName' ? 'name' : undefined}
        onChange={(e) => onChange(name, e.target.value)}
      />
      {error ? <small className="checkout-error">{error}</small> : null}
    </label>
  );
}

export default function CheckoutPage() {
  const router = useRouter();
  const cart = useCart();
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [openFailed, setOpenFailed] = useState(false);
  const [copyLabel, setCopyLabel] = useState('Copy Message');

  const items = cart.enrichedItems;
  const summary = useMemo(() => ({
    subtotal: cart.subtotal,
    shipping: cart.shipping,
    total: cart.total,
  }), [cart.subtotal, cart.shipping, cart.total]);

  function setField(name, value) {
    setForm((f) => ({ ...f, [name]: value }));
    setErrors((e) => ({ ...e, [name]: undefined }));
  }

  async function submit(e) {
    e.preventDefault();
    const found = validate(form, items.length);
    setErrors(found);
    if (Object.keys(found).length) {
      cart.notify('Please check the highlighted fields.');
      return;
    }

    setBusy(true);
    try {
      const payload = {
        ...form,
        mobile: normalizeMobile(form.mobile),
        whatsapp: form.whatsapp ? normalizeMobile(form.whatsapp) : '',
        pincode: String(form.pincode).replace(/\D/g, ''),
        items: items.map((i) => ({ id: i.id, qty: i.qty })),
      };
      const res = await fetch('/api/orders/whatsapp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || 'Could not prepare your order.');
      setResult(data);
      setOpenFailed(false);
      if (data.whatsappUrl) {
        const opened = window.open(data.whatsappUrl, '_blank', 'noopener,noreferrer');
        if (!opened) setOpenFailed(true);
      } else {
        setOpenFailed(true);
      }
    } catch (err) {
      cart.notify(err.message || 'Could not prepare your order.');
    } finally {
      setBusy(false);
    }
  }

  async function copyMessage() {
    if (!result?.message) return;
    try {
      await navigator.clipboard.writeText(result.message);
      setCopyLabel('Copied!');
      window.setTimeout(() => setCopyLabel('Copy Message'), 1800);
    } catch {
      setCopyLabel('Select & copy below');
    }
  }

  function finish() {
    cart.clearCart();
    router.push('/');
  }

  if (result) {
    return (
      <PublicShell>
        <div className="checkout-page">
          <div className="notice-card">
            <h1>Your order details are ready</h1>
            <p>
              Please send the pre-filled WhatsApp message to complete your order. Your order reference is{' '}
              <strong>{result.order?.orderId}</strong>. It stays <strong>Awaiting WhatsApp Confirmation</strong> until our team confirms it.
            </p>
            <p className="notice-reference">REFERENCE: {result.order?.orderId}</p>
            <p>Order total: <strong>{formatINR(result.order?.total ?? summary.total)}</strong> · Payment method: Cash on Delivery</p>
            {openFailed ? (
              <div className="checkout-alert" style={{ textAlign: 'left' }}>
                WhatsApp could not open automatically. Use the button below or copy the message and send it manually.
              </div>
            ) : null}
            <pre className="notice-message">{result.message}</pre>
            <div className="notice-actions">
              {result.whatsappUrl ? (
                <a className="btn whatsapp-submit" href={result.whatsappUrl} target="_blank" rel="noreferrer">
                  {openFailed ? 'Retry — Open WhatsApp' : 'Open WhatsApp'}
                </a>
              ) : null}
              <button type="button" className="btn btn-outline-light" onClick={copyMessage}>{copyLabel}</button>
              <button type="button" className="btn btn-ghost" onClick={() => { setResult(null); setOpenFailed(false); }}>Edit Order</button>
              <button type="button" className="btn btn-primary" onClick={finish}>I’ve Sent the Message</button>
            </div>
          </div>
        </div>
      </PublicShell>
    );
  }

  if (!cart.ready) {
    return (
      <PublicShell>
        <div className="checkout-page"><div className="notice-card"><h1>Preparing your bag…</h1><p>Loading your saved cart.</p></div></div>
      </PublicShell>
    );
  }

  if (!items.length) {
    return (
      <PublicShell>
        <div className="checkout-page">
          <div className="empty-cart-page">
            <h1>Your bag is empty</h1>
            <p>Add a piece you love before placing an order on WhatsApp.</p>
            <Link href="/#new-arrivals" className="btn btn-primary">Shop the Collection</Link>
          </div>
        </div>
      </PublicShell>
    );
  }

  return (
    <PublicShell>
      <div className="checkout-page">
        <div className="container">
          <div className="checkout-heading">
            <p className="eyebrow">Secure WhatsApp Checkout</p>
            <h1>Complete Your Order</h1>
            <p>Enter your details and we’ll prepare the complete order message for WhatsApp. No payment gateway is used.</p>
          </div>

          <form className="checkout-grid" onSubmit={submit} noValidate>
            <div>
              <section className="checkout-card">
                <h2>Customer Details</h2>
                <p>We’ll use these details to confirm your order and arrange delivery.</p>
                <div className="form-grid">
                  <Field label="Full Name" name="customerName" value={form.customerName} onChange={setField} error={errors.customerName} required placeholder="Your full name" className="form-field-full" />
                  <Field label="Mobile Number" name="mobile" value={form.mobile} onChange={setField} error={errors.mobile} required placeholder="10-digit mobile number" />
                  <Field label="WhatsApp Number (if different)" name="whatsapp" value={form.whatsapp} onChange={setField} error={errors.whatsapp} placeholder="Optional" />
                  <Field label="Email (optional)" name="email" type="email" value={form.email} onChange={setField} error={errors.email} placeholder="you@example.com" className="form-field-full" />
                </div>
              </section>

              <section className="checkout-card">
                <h2>Delivery Address</h2>
                <p>Please share the complete address so we can check delivery availability.</p>
                <div className="form-grid">
                  <Field label="House / Flat Number" name="houseNumber" value={form.houseNumber} onChange={setField} error={errors.houseNumber} required placeholder="Flat / House no." />
                  <Field label="Building / Street" name="street" value={form.street} onChange={setField} error={errors.street} required placeholder="Building, street" />
                  <Field label="Area / Locality" name="area" value={form.area} onChange={setField} error={errors.area} required placeholder="Area or locality" />
                  <Field label="City" name="city" value={form.city} onChange={setField} error={errors.city} required placeholder="City" />
                  <Field label="State" name="state" value={form.state} onChange={setField} error={errors.state} required placeholder="State" />
                  <Field label="Pincode" name="pincode" value={form.pincode} onChange={setField} error={errors.pincode} required placeholder="6-digit pincode" />
                  <Field label="Landmark (optional)" name="landmark" value={form.landmark} onChange={setField} placeholder="Nearby landmark" className="form-field-full" />
                  <label className="checkout-label form-field-full">
                    <span>Notes (optional)</span>
                    <textarea
                      name="notes"
                      rows="3"
                      value={form.notes}
                      placeholder="Anything we should know?"
                      onChange={(e) => setField('notes', e.target.value)}
                    />
                  </label>
                </div>
              </section>
            </div>

            <aside className="summary-card">
              <h2>Order Summary</h2>
              {items.map((item) => (
                <div className="summary-item" key={item.id}>
                  <img src={item.product.image || ''} alt={item.product.name} />
                  <div>
                    <strong>{item.product.name}</strong>
                    <small>Qty {item.qty} · {formatINR(item.price)} each</small>
                    {item.original > item.price ? <small><s>{formatINR(item.original)}</s></small> : null}
                  </div>
                  <span>{formatINR(item.lineTotal)}</span>
                </div>
              ))}
              <div className="summary-total-row"><span>Subtotal</span><strong>{formatINR(summary.subtotal)}</strong></div>
              <div className="summary-total-row"><span>Shipping</span><strong>{summary.shipping === 0 ? 'Complimentary' : formatINR(summary.shipping)}</strong></div>
              <div className="summary-total-row grand"><span>Grand Total</span><strong>{formatINR(summary.total)}</strong></div>
              {errors.items ? <div className="checkout-alert">{errors.items}</div> : null}
              <button type="submit" className="btn whatsapp-submit" disabled={busy}>
                {busy ? 'Preparing Order…' : 'Place Order on WhatsApp'}
              </button>
              <p className="checkout-disclaimer">
                Opening WhatsApp does not send the message automatically. Send the pre-filled message to complete your order. Our team will confirm it manually.
              </p>
              <Link href="/#new-arrivals" className="public-top-link" style={{ marginTop: '18px', display: 'flex', justifyContent: 'center' }}>← Continue shopping</Link>
            </aside>
          </form>
        </div>
        </div>
      </PublicShell>
    );
}
