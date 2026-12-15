import { json, error, requireAdminOrResponse, getCollection, createRecord, updateRecord, asNumber } from '@/lib/api-helpers';
import { readJSON, writeJSON } from '@/lib/storage';

export const dynamic = 'force-dynamic';

function validateOrder(body) {
  const name = String(body.customerName || '').trim();
  const email = String(body.email || '').trim().toLowerCase();
  const phone = String(body.phone || '').trim();
  const address = String(body.address || '').trim();
  const items = Array.isArray(body.items) ? body.items : [];
  if (!name) return 'Customer name is required.';
  if (!phone) return 'Phone number is required.';
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return 'A valid email is required.';
  if (!address) return 'Delivery address is required.';
  if (!items.length) return 'Cart is empty.';
  return null;
}

export async function GET() {
  try {
    const { response } = await requireAdminOrResponse();
    if (response) return response;
    const orders = await getCollection('orders.json');
    orders.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
    return json({ ok: true, orders });
  } catch {
    return error('Failed to load orders.', 500);
  }
}

export async function POST(req) {
  try {
    const body = await req.json().catch(() => ({}));
    const validation = validateOrder(body);
    if (validation) return error(validation);

    const products = await getCollection('products.json');
    const productMap = new Map(products.map((p) => [String(p.id), p]));

    let subtotal = 0;
    const orderItems = [];
    for (const raw of body.items) {
      const id = String(raw.id || raw.productId || '');
      const qty = Math.max(1, Math.floor(asNumber(raw.qty || raw.quantity, 1)));
      const p = productMap.get(id);
      if (!p) return error(`Product not found: ${id}`);
      if (p.enabled === false) return error(`Product is unavailable: ${p.name}`);
      const available = Math.max(0, Math.floor(asNumber(p.stock, 0)));
      if (available < qty) return error(`Only ${available} left in stock for ${p.name}.`);
      if (qty > 20) return error('Maximum quantity per product is 20.');
      const price = Math.max(0, Math.floor(asNumber(p.price, 0)));
      if (price <= 0) return error(`Invalid price for ${p.name}.`);
      subtotal += price * qty;
      orderItems.push({
        id: p.id,
        name: p.name,
        image: p.image,
        qty,
        price,
        lineTotal: price * qty,
      });
    }

    const shipping = subtotal >= 999 ? 0 : 99;
    const total = subtotal + shipping;

    // Duplicate-submission guard (same email + phone + total within 60s)
    const orders = await getCollection('orders.json');
    const now = Date.now();
    const duplicate = orders.find((o) => {
      const t = new Date(o.createdAt || 0).getTime();
      return (
        o.email === String(body.email || '').trim().toLowerCase() &&
        o.phone === String(body.phone || '').trim() &&
        asNumber(o.total, 0) === total &&
        now - t < 60 * 1000
      );
    });
    if (duplicate) {
      return json({ ok: true, duplicate: true, order: duplicate }, 200);
    }

    const orderId = `PP${Date.now().toString().slice(-8)}${Math.floor(Math.random() * 90 + 10)}`;
    const order = await createRecord('orders.json', {
      orderId,
      customerName: String(body.customerName).trim(),
      email: String(body.email).trim().toLowerCase(),
      phone: String(body.phone).trim(),
      address: String(body.address).trim(),
      city: String(body.city || '').trim(),
      pincode: String(body.pincode || '').trim(),
      items: orderItems,
      subtotal,
      shipping,
      total,
      paymentMethod: 'Cash on Delivery',
      paymentStatus: 'Pending',
      status: 'Pending',
      notes: String(body.notes || '').trim(),
    }, 'order', `Create order ${orderId}`);

    // Reduce stock safely
    for (const item of orderItems) {
      const product = productMap.get(item.id);
      if (product) {
        product.stock = Math.max(0, Math.floor(asNumber(product.stock, 0)) - item.qty);
      }
    }
    await writeJSON('products.json', products, 'Update stock after order');

    // Upsert customer
    const customers = await readJSON('customers.json');
    const customerList = Array.isArray(customers) ? customers : [];
    const emailKey = order.email;
    let customer = customerList.find((c) => String(c.email).toLowerCase() === emailKey);
    if (!customer) {
      customer = {
        id: `cust-${Date.now().toString(36)}`,
        name: order.customerName,
        email: order.email,
        phone: order.phone,
        createdAt: new Date().toISOString(),
      };
      customerList.push(customer);
    } else {
      customer.name = order.customerName;
      customer.phone = order.phone;
    }
    await writeJSON('customers.json', customerList, 'Update customer records');

    return json({ ok: true, order }, 201);
  } catch (e) {
    return error('Failed to create order.', 500);
  }
}

