import { json, error, requireAdminOrResponse, updateRecord, deleteRecord } from '@/lib/api-helpers';
import { readJSON, writeJSON } from '@/lib/storage';
import { asNumber } from '@/lib/catalog';

export const dynamic = 'force-dynamic';

const VALID_STATUSES = [
  'Awaiting WhatsApp Confirmation',
  'Confirmed',
  'Processing',
  'Shipped',
  'Delivered',
  'Cancelled',
  'Pending',
];
const VALID_PAYMENT = ['Pending', 'Paid', 'Refunded'];

async function adjustStock(order, direction) {
  if (!Array.isArray(order.items) || !order.items.length) return;
  const productsRaw = await readJSON('products.json');
  const products = Array.isArray(productsRaw) ? productsRaw : [];
  let changed = false;
  for (const item of order.items) {
    const product = products.find((p) => String(p.id) === String(item.id || item.productId));
    if (!product) continue;
    const qty = Math.max(1, Math.floor(asNumber(item.qty ?? item.quantity, 1)));
    const current = Math.max(0, Math.floor(asNumber(product.stock, 0)));
    product.stock = direction === 'deduct'
      ? Math.max(0, current - qty)
      : current + qty;
    changed = true;
  }
  if (changed) await writeJSON('products.json', products, `Update stock for order ${order.orderId || order.id}`);
}

export async function PUT(req, { params }) {
  try {
    const { response } = await requireAdminOrResponse();
    if (response) return response;
    const body = await req.json().catch(() => ({}));
    const patch = {};
    if ('status' in body) {
      if (!VALID_STATUSES.includes(body.status)) return error('Invalid order status.');
      patch.status = body.status;
    }
    if ('paymentStatus' in body) {
      if (!VALID_PAYMENT.includes(body.paymentStatus)) return error('Invalid payment status.');
      patch.paymentStatus = body.paymentStatus;
    }
    if ('notes' in body) patch.notes = String(body.notes || '');

    const { id } = await params;
    const ordersRaw = await readJSON('orders.json');
    const orders = Array.isArray(ordersRaw) ? ordersRaw : [];
    const existing = orders.find((o) => String(o.id) === id || String(o.orderId) === id);
    if (!existing) return error('Order not found.', 404);

    if (patch.status === 'Confirmed' && existing.status !== 'Confirmed' && !existing.stockDeducted) {
      await adjustStock(existing, 'deduct');
      patch.stockDeducted = true;
      patch.whatsappStatus = 'Confirmed by admin';
      patch.confirmedAt = new Date().toISOString();
    }
    if (patch.status === 'Cancelled' && existing.stockDeducted && !existing.stockRestored) {
      await adjustStock(existing, 'restore');
      patch.stockRestored = true;
    }

    const updated = await updateRecord('orders.json', existing.id, patch, `Update order ${existing.orderId || id}`);
    if (!updated) return error('Order not found.', 404);
    return json({ ok: true, order: updated });
  } catch (e) {
    return error(`Failed to update order: ${e.message || 'Unknown error'}`, 500);
  }
}

export async function DELETE(req, { params }) {
  try {
    const { response } = await requireAdminOrResponse();
    if (response) return response;
    const { id } = await params;
    const ok = await deleteRecord('orders.json', id, `Delete order ${id}`);
    if (!ok) return error('Order not found.', 404);
    return json({ ok: true });
  } catch {
    return error('Failed to delete order.', 500);
  }
}
