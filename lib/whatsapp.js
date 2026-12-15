import { formatINR } from './catalog';

export const DEFAULT_ORDER_TEMPLATE = `Hello Pearl Purse! I would like to place an order.

*ORDER DETAILS*
Order Reference: {ORDER_ID}

*CUSTOMER DETAILS*
Name: {CUSTOMER_NAME}
Mobile: {MOBILE_NUMBER}
WhatsApp: {WHATSAPP_NUMBER}

*DELIVERY ADDRESS*
House/Flat: {HOUSE_NUMBER}
Building/Street: {STREET}
Area: {AREA}
City: {CITY}
State: {STATE}
Pincode: {PINCODE}
Landmark: {LANDMARK}

*PRODUCT DETAILS*
{PRODUCT_LIST}

Subtotal: ₹{SUBTOTAL}
Shipping: ₹{SHIPPING}
*TOTAL AMOUNT: ₹{TOTAL}*

Payment Method: Cash on Delivery

Please confirm my order and delivery availability.

Thank you!`;

export const DEFAULT_ENQUIRY_TEMPLATE =
  'Hello Pearl Purse! I am interested in {PRODUCT_NAME}. Please share availability and delivery details.';

export function normalizeWhatsAppNumber(input) {
  if (!input) return '';
  let value = String(input).trim();
  const waMatch = value.match(/wa\.me\/([^\s?/]+)/i);
  if (waMatch) value = waMatch[1];
  let digits = value.replace(/\D/g, '');
  if (digits.length === 10) digits = `91${digits}`;
  return digits;
}

export function isValidWhatsAppNumber(input) {
  const digits = normalizeWhatsAppNumber(input);
  return digits.length >= 8 && digits.length <= 15;
}

export function getWhatsAppSettings(settings = {}) {
  const configured = settings.whatsappSettings || {};
  const number = normalizeWhatsAppNumber(
    configured.number || settings.whatsapp || settings.contactPhone || '',
  );
  return {
    number,
    valid: number.length >= 8 && number.length <= 15,
    orderMessageTemplate: configured.orderMessageTemplate || DEFAULT_ORDER_TEMPLATE,
    enquiryMessage: configured.enquiryMessage || DEFAULT_ENQUIRY_TEMPLATE,
    floatingButton: {
      enabled: configured.floatingButton?.enabled !== false,
      position: configured.floatingButton?.position || 'bottom-right',
      label: configured.floatingButton?.label || 'Chat with us',
    },
  };
}

export function getWhatsAppUrl(number, message) {
  const digits = normalizeWhatsAppNumber(number);
  if (!digits || digits.length < 8 || digits.length > 15) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message || '')}`;
}

function fillTemplate(template, values) {
  return String(template || '').replace(/\{([A-Z_]+)\}/g, (match, key) => (
    values[key] === undefined || values[key] === null ? '' : String(values[key])
  ));
}

export function buildProductList(items = []) {
  return items.map((item) => {
    const name = item.name || 'Product';
    const qty = Math.max(1, Number(item.qty || 1));
    const sale = Number(item.salePrice ?? item.price ?? 0);
    const lineTotal = Number(item.lineTotal ?? sale * qty);
    return `${name}\n  Qty: ${qty} | Sale price: ${formatINR(sale)} | Line total: ${formatINR(lineTotal)}`;
  }).join('\n\n');
}

export function buildOrderMessage(order, settings = {}) {
  const wa = getWhatsAppSettings(settings);
  const values = {
    ORDER_ID: order.orderId || '',
    CUSTOMER_NAME: order.customerName || '',
    MOBILE_NUMBER: order.mobile || order.phone || '',
    WHATSAPP_NUMBER: order.whatsapp || order.mobile || order.phone || '',
    HOUSE_NUMBER: order.houseNumber || '',
    STREET: order.street || '',
    AREA: order.area || '',
    CITY: order.city || '',
    STATE: order.state || '',
    PINCODE: order.pincode || '',
    LANDMARK: order.landmark || '',
    PRODUCT_LIST: buildProductList(order.items || []),
    SUBTOTAL: formatINR(order.subtotal),
    SHIPPING: formatINR(order.shipping),
    TOTAL: formatINR(order.total),
  };
  return fillTemplate(wa.orderMessageTemplate, values);
}

export function buildEnquiryMessage(product, settings = {}) {
  const wa = getWhatsAppSettings(settings);
  return fillTemplate(wa.enquiryMessage, {
    PRODUCT_NAME: product?.name || 'a Pearl Purse product',
    PRODUCT_URL: product?.url || '',
  });
}

export function getOrderWhatsAppUrl(order, settings = {}) {
  const wa = getWhatsAppSettings(settings);
  const message = buildOrderMessage(order, settings);
  return { message, url: getWhatsAppUrl(wa.number, message) };
}

export function getEnquiryWhatsAppUrl(product, settings = {}) {
  const wa = getWhatsAppSettings(settings);
  const message = buildEnquiryMessage(product, settings);
  return { message, url: getWhatsAppUrl(wa.number, message) };
}
