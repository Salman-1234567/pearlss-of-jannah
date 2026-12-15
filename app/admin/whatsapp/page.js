'use client';

import { useEffect, useMemo, useState } from 'react';
import { useApi } from '@/components/useApi';
import {
  DEFAULT_ENQUIRY_TEMPLATE,
  DEFAULT_ORDER_TEMPLATE,
  buildOrderMessage,
  getWhatsAppSettings,
  getWhatsAppUrl,
  normalizeWhatsAppNumber,
} from '@/lib/whatsapp';

const REQUIRED_TOKENS = [
  'ORDER_ID',
  'CUSTOMER_NAME',
  'PRODUCT_LIST',
  'SUBTOTAL',
  'SHIPPING',
  'TOTAL',
  'MOBILE_NUMBER',
  'HOUSE_NUMBER',
  'STREET',
  'AREA',
  'CITY',
  'STATE',
  'PINCODE',
];

const SAMPLE_ORDER = {
  orderId: 'PPWA12345678',
  customerName: 'Aanya Sharma',
  mobile: '9876543210',
  whatsapp: '9876543210',
  houseNumber: '12, Lotus Villa',
  street: 'Linking Road',
  area: 'Bandra West',
  city: 'Mumbai',
  state: 'Maharashtra',
  pincode: '400050',
  landmark: 'Near the garden',
  items: [
    { name: 'Aurelia Tote', qty: 2, salePrice: 2499, lineTotal: 4998 },
    { name: 'Noir Sling', qty: 1, salePrice: 1999, lineTotal: 1999 },
  ],
  subtotal: 6997,
  shipping: 0,
  total: 6997,
};

export default function WhatsAppSettingsPage() {
  const { request, loading, error, setError } = useApi();
  const [doc, setDoc] = useState(null);
  const [form, setForm] = useState({
    number: '',
    orderMessageTemplate: DEFAULT_ORDER_TEMPLATE,
    enquiryMessage: DEFAULT_ENQUIRY_TEMPLATE,
    floatingButton: { enabled: true, position: 'bottom-right', label: 'Chat with us' },
  });
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const data = await request('/api/settings');
        if (!active) return;
        const settings = data.settings || {};
        const wa = getWhatsAppSettings(settings);
        setDoc(settings);
        setForm({
          number: wa.number,
          orderMessageTemplate: wa.orderMessageTemplate,
          enquiryMessage: wa.enquiryMessage,
          floatingButton: { ...wa.floatingButton },
        });
      } catch { /* handled by the API hook */ }
    })();
    return () => { active = false; };
  }, [request]);

  const missingTokens = useMemo(() => (
    REQUIRED_TOKENS.filter((token) => !form.orderMessageTemplate.includes(`{${token}}`))
  ), [form.orderMessageTemplate]);

  const previewMessage = useMemo(() => (
    buildOrderMessage(SAMPLE_ORDER, { whatsappSettings: form })
  ), [form]);
  const previewUrl = useMemo(() => getWhatsAppUrl(form.number, previewMessage), [form.number, previewMessage]);
  const enquiryPreview = useMemo(() => (
    getWhatsAppSettings({ whatsappSettings: form }).enquiryMessage
      .replace('{PRODUCT_NAME}', 'Aurelia Tote')
      .replace('{PRODUCT_URL}', 'https://example.com/product/aurelia-tote')
  ), [form]);

  function setField(name, value) {
    setSaved(false);
    setForm((current) => ({ ...current, [name]: value }));
  }

  function setFloating(name, value) {
    setSaved(false);
    setForm((current) => ({
      ...current,
      floatingButton: { ...current.floatingButton, [name]: value },
    }));
  }

  async function save() {
    setSaved(false);
    setError('');
    const number = normalizeWhatsAppNumber(form.number);
    if (!number || number.length < 8 || number.length > 15) {
      setError('Enter a valid WhatsApp number with country code (for example 919876543210).');
      return;
    }
    if (missingTokens.length) {
      setError(`The order template is missing required placeholders: ${missingTokens.join(', ')}.`);
      return;
    }
    if (!form.orderMessageTemplate.trim() || !form.enquiryMessage.trim()) {
      setError('Both message templates are required.');
      return;
    }

    const waLink = `https://wa.me/${number}`;
    const nextDoc = {
      ...(doc || {}),
      whatsapp: waLink,
      social: { ...((doc || {}).social || {}), whatsapp: waLink },
      whatsappSettings: {
        number,
        orderMessageTemplate: form.orderMessageTemplate,
        enquiryMessage: form.enquiryMessage,
        floatingButton: {
          enabled: !!form.floatingButton.enabled,
          position: form.floatingButton.position === 'bottom-left' ? 'bottom-left' : 'bottom-right',
          label: String(form.floatingButton.label || 'Chat with us').trim() || 'Chat with us',
        },
      },
    };
    try {
      await request('/api/settings', { method: 'PUT', body: nextDoc });
      setDoc(nextDoc);
      setForm((current) => ({ ...current, number }));
      setSaved(true);
      window.setTimeout(() => setSaved(false), 3500);
    } catch { /* handled by the API hook */ }
  }

  if (!doc) {
    return <div className="panel"><p className="muted">Loading WhatsApp settings…</p></div>;
  }

  return (
    <div>
      {error ? <div className="form-error">{error}</div> : null}
      {saved ? <div className="form-success">WhatsApp settings saved. Public pages use these values immediately.</div> : null}

      <div className="admin-grid-2">
        <div>
          <section className="panel">
            <p className="section-label">Order destination</p>
            <h2>WhatsApp Number</h2>
            <div className="admin-form">
              <label className="form-field full">
                <span>Business WhatsApp number (with country code)</span>
                <input
                  className="field-input"
                  value={form.number}
                  placeholder="919876543210 or https://wa.me/919876543210"
                  onChange={(e) => setField('number', e.target.value)}
                />
              </label>
              <p className="muted" style={{ gridColumn: '1 / -1', margin: 0 }}>
                This number receives checkout orders and general enquiries. Do not include spaces or the + sign.
              </p>
            </div>
          </section>

          <section className="panel">
            <p className="section-label">Message templates</p>
            <h2>Order Message Template</h2>
            <div className="admin-form">
              <label className="form-field full">
                <span>Sent as the pre-filled checkout message</span>
                <textarea
                  className="field-input"
                  rows="18"
                  value={form.orderMessageTemplate}
                  onChange={(e) => setField('orderMessageTemplate', e.target.value)}
                />
              </label>
              <p className="muted" style={{ gridColumn: '1 / -1', margin: 0 }}>
                Placeholders: {'{ORDER_ID}'}, {'{CUSTOMER_NAME}'}, {'{MOBILE_NUMBER}'}, {'{WHATSAPP_NUMBER}'}, {'{HOUSE_NUMBER}'}, {'{STREET}'}, {'{AREA}'}, {'{CITY}'}, {'{STATE}'}, {'{PINCODE}'}, {'{LANDMARK}'}, {'{PRODUCT_LIST}'}, {'{SUBTOTAL}'}, {'{SHIPPING}'}, {'{TOTAL}'}. Unknown placeholders are removed automatically.
              </p>
              {missingTokens.length ? (
                <p className="form-error" style={{ gridColumn: '1 / -1', margin: 0 }}>
                  Missing required placeholders: {missingTokens.map((t) => `{${t}}`).join(', ')}
                </p>
              ) : null}
            </div>
          </section>

          <section className="panel">
            <h2>Enquiry Message</h2>
            <div className="admin-form">
              <label className="form-field full">
                <span>Used by the floating WhatsApp button</span>
                <textarea
                  className="field-input"
                  rows="4"
                  value={form.enquiryMessage}
                  onChange={(e) => setField('enquiryMessage', e.target.value)}
                />
              </label>
              <p className="muted" style={{ gridColumn: '1 / -1', margin: 0 }}>
                Available placeholders: {'{PRODUCT_NAME}'} and {'{PRODUCT_URL}'}.
              </p>
            </div>
          </section>

          <section className="panel">
            <p className="section-label">Public display</p>
            <h2>Floating WhatsApp Button</h2>
            <div className="admin-form">
              <label className="checkbox-field form-field">
                <input
                  type="checkbox"
                  checked={!!form.floatingButton.enabled}
                  onChange={(e) => setFloating('enabled', e.target.checked)}
                />
                <span>Show floating button on public pages</span>
              </label>
              <label className="form-field">
                <span>Position</span>
                <select
                  className="field-input"
                  value={form.floatingButton.position}
                  onChange={(e) => setFloating('position', e.target.value)}
                >
                  <option value="bottom-right">Bottom right</option>
                  <option value="bottom-left">Bottom left</option>
                </select>
              </label>
              <label className="form-field">
                <span>Button label</span>
                <input
                  className="field-input"
                  value={form.floatingButton.label}
                  placeholder="Chat with us"
                  onChange={(e) => setFloating('label', e.target.value)}
                />
              </label>
              <p className="muted" style={{ gridColumn: '1 / -1', margin: 0 }}>
                The button never appears in the admin area. It opens WhatsApp with the enquiry message; nothing is sent automatically.
              </p>
            </div>
          </section>

          <div className="form-actions sticky-actions">
            <button className="primary-btn" onClick={save} disabled={loading}>
              {loading ? 'Saving…' : 'Save WhatsApp Settings'}
            </button>
          </div>
        </div>

        <aside className="panel">
          <p className="section-label">Live preview</p>
          <h2>Order Message</h2>
          <p className="muted">Generated from the template using sample order data. The server regenerates the real message using verified prices.</p>
          <pre className="code-block" style={{ maxHeight: '520px', overflowY: 'auto' }}>{previewMessage}</pre>
          {previewUrl ? (
            <a className="mini-btn" href={previewUrl} target="_blank" rel="noreferrer" style={{ marginTop: '12px' }}>
              Open Preview in WhatsApp
            </a>
          ) : <p className="form-error">Enter a valid number to enable the preview link.</p>}

          <h2 style={{ marginTop: '26px' }}>Enquiry Message</h2>
          <pre className="code-block">{enquiryPreview}</pre>
          <p className="muted">
            Saving does not send any message. Customers still press send in WhatsApp, and orders remain Awaiting WhatsApp Confirmation until an admin confirms them.
          </p>
        </aside>
      </div>
    </div>
  );
}
