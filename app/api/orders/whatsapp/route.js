import { json, error, getCollection } from '@/lib/api-helpers';
import { readJSON, writeJSON } from '@/lib/storage';
import { getRegularPrice, getSalePrice, asNumber } from '@/lib/catalog';
import { getOrderWhatsAppUrl, isValidWhatsAppNumber, normalizeWhatsAppNumber } from '@/lib/whatsapp';

export const dynamic = 'force-dynamic';

const AWAITING = 'Awaiting WhatsApp Confirmation';

function clean(value) {
  return String(value || '').trim();
}

function digits(value) {
  return String(value || '').replace(/\D/g, '');
}

function validate(body) {
  const required = [
    'customerName', 'mobile', 'houseNumber', 'street', 'area', 'city', 'state', 'pincode',
  ];
  for (const key of required) {
    if (!clean(body[key])) return `${key.replace(/([A-Z])/g, ' $1')} is required.`;
  }
  if (!isValidWhatsAppNumber(body.mobile)) return 'Enter a valid mobile number.';
  if (body.whatsapp && !isValidWhatsAppNumber(body.whatsapp)) return 'Enter a valid WhatsApp number.';
  if (!/^\d{4,6}$/.test(digits(body.pincode))) return 'Enter a valid pincode.';
  if (!Array.isArray(body.items) || !body.items.length) return 'Your cart is empty.';
  return null;
}

function signature(body, total) {
  return JSON.stringify({
    mobile: digits(body.mobile),
    email: clean(body.email).toLowerCase(),
    total,
    items: body.items.map((i) => `${i.id}:${i.qty}`).sort().join(','),
  });
}

export async function POST(req) {
  try {
    const body = await req.json().catch(() => ({}));
    const validation = validate(body);
    if (validation) return error(validation);

    const products = await getCollection('products.json');
    const productMap = new Map(products.map((p) => [String(p.id), p]));

    const merged = new Map();
    for (const raw of body.items) {
      const id = String(raw.id || raw.productId || '');
      const qty = Math.floor(asNumber(raw.qty ?? raw.quantity, 1));
      if (!id) return error('Invalid cart item.');
      if (qty < 1 || qty > 20) return error('Maximum quantity per product is 20.');
      merged.set(id, (merged.get(id) || 0) + qty);
    }

    const items = [];
    let subtotal = 0;
    for (const [id, qty] of merged.entries()) {
      const product = productMap.get(id);
      if (!product) return error(`Product not found: ${id}`);
      if (product.enabled === false) return error(`Product is unavailable: ${product.name}`);
      const stock = Math.max(0, Math.floor(asNumber(product.stock, 0)));
      if (stock < qty) return error(`Only ${stock} left in stock for ${product.name}.`);
      const regularPrice = Math.max(0, Math.floor(getRegularPrice(product)));
      const salePrice = Math.max(0, Math.floor(getSalePrice(product)));
      if (salePrice <= 0) return error(`Invalid price for ${product.name}.`);
      const lineTotal = salePrice * qty;
      subtotal += lineTotal;
      items.push({
        id: product.id,
        name: product.name,
        image: product.image || '',
        qty,
        regularPrice,
        salePrice,
        price: salePrice,
        lineTotal,
      });
    }

    const settingsRaw = await readJSON('settings.json');
    const settings = settingsRaw && typeof settingsRaw === 'object' ? settingsRaw : {};
    const shippingConfig = settings.shipping || {};
    const freeAbove = Math.max(0, asNumber(shippingConfig.freeAbove, 999));
    const shippingCharge = Math.max(0, asNumber(shippingConfig.charge, 99));
    const shipping = subtotal >= freeAbove ? 0 : shippingCharge;
    const total = subtotal + shipping;

    const orders = await getCollection('orders.json');
    const sig = signature(body, total);
    const duplicate = orders.find((o) => {
      const age = Date.now() - new Date(o.createdAt || 0).getTime();
      return age >= 0 && age < 60 * 1000 && (o.submissionSignature === sig || (
        o.mobile === digits(body.mobile) && Number(o.total) === total
      ));
    });
    if (duplicate) {
      const prepared = getOrderWhatsAppUrl(duplicate, settings);
      return json({
        ok: true,
        duplicate: true,
        order: duplicate,
        whatsappUrl: prepared.url,
        message: prepared.message,
      });
    }

    const orderId = `PPWA${Date.now().toString().slice(-8)}${Math.floor(Math.random() * 90 + 10)}`;
    const now = new Date().toISOString();
    const order = {
      id: `order-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
      orderId,
      source: 'WhatsApp',
      customerName: clean(body.customerName),
      mobile: digits(body.mobile),
      phone: digits(body.mobile),
      whatsapp: digits(body.whatsapp || body.mobile),
      email: clean(body.email).toLowerCase(),
      houseNumber: clean(body.houseNumber),
      street: clean(body.street),
      area: clean(body.area),
      city: clean(body.city),
      state: clean(body.state),
      pincode: digits(body.pincode),
      landmark: clean(body.landmark),
      address: `${clean(body.houseNumber)}, ${clean(body.street)}, ${clean(body.area)}, ${clean(body.city)}, ${clean(body.state)} - ${digits(body.pincode)}`,
      items,
      subtotal,
      shipping,
      total,
      paymentMethod: 'Cash on Delivery',
      paymentStatus: 'Pending',
      status: AWAITING,
      whatsappStatus: 'Awaiting Confirmation',
      notes: clean(body.notes),
      submissionSignature: sig,
      createdAt: now,
      updatedAt: now,
    };

    const prepared = getOrderWhatsAppUrl(order, settings);
    if (!prepared.url) {
      return error('WhatsApp number is not configured. Please set it in admin WhatsApp Settings.', 500);
    }
    order.whatsappMessage = prepared.message;
    order.whatsappUrl = prepared.url;

    orders.push(order);
    await writeJSON('orders.json', orders, `Create WhatsApp order ${orderId}`);

    const customerListRaw = await readJSON('customers.json');
    const customers = Array.isArray(customerListRaw) ? customerListRaw : [];
    let customer = customers.find((c) => digits(c.phone || c.mobile) === order.mobile || (
      order.email && String(c.email || '').toLowerCase() === order.email
    ));
    if (!customer) {
      customer = {
        id: `cust-${Date.now().toString(36)}`,
        name: order.customerName,
        mobile: order.mobile,
        phone: order.mobile,
        email: order.email,
        createdAt: now,
      };
      customers.push(customer);
    } else {
      customer.name = order.customerName;
      customer.mobile = order.mobile;
      customer.phone = order.mobile;
      if (order.email) customer.email = order.email;
    }
    customer.updatedAt = now;
    await writeJSON('customers.json', customers, `Update customer ${order.customerName}`);

    return json({
      ok: true,
      duplicate: false,
      order,
      whatsappUrl: prepared.url,
      message: prepared.message,
    }, 201);
  } catch (e) {
    return error(`Failed to prepare WhatsApp order: ${e.message || 'Unknown error'}`, 500);
  }
}
