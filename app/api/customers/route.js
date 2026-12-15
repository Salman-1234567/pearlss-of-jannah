import { json, error, requireAdminOrResponse, getCollection } from '@/lib/api-helpers';
import { readJSONSafe } from '@/lib/storage';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const { response } = await requireAdminOrResponse();
    if (response) return response;

    const customers = await getCollection('customers.json');
    const orders = await getCollection('orders.json');

    const enriched = customers.map((c) => {
      const own = orders.filter((o) => String(o.email || '').toLowerCase() === String(c.email || '').toLowerCase());
      const spent = own.reduce((sum, o) => sum + (Number(o.total) || 0), 0);
      return {
        ...c,
        totalOrders: own.length,
        totalSpending: spent,
        orders: own.map((o) => ({
          id: o.id,
          orderId: o.orderId,
          createdAt: o.createdAt,
          total: o.total,
          status: o.status,
        })),
      };
    });

    enriched.sort((a, b) => b.totalSpending - a.totalSpending);
    return json({ ok: true, customers: enriched });
  } catch {
    return error('Failed to load customers.', 500);
  }
}

