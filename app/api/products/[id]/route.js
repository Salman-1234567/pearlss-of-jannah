import { json, error, requireAdminOrResponse, getCollection, updateRecord, deleteRecord } from '@/lib/api-helpers';
import { normalizeProductPrices, getDiscountPercent } from '@/lib/catalog';

export const dynamic = 'force-dynamic';

export async function GET(req, { params }) {
  try {
    const { id } = await params;
    const products = await getCollection('products.json');
    const product = products.find((p) => String(p.id) === id || String(p.slug) === id);
    if (!product) return error('Product not found.', 404);
    const { session } = await requireAdminOrResponse();
    if (product.enabled === false && !session) return error('Product not found.', 404);
    return json({
      ok: true,
      product: {
        ...product,
        regularPrice: product.regularPrice ?? product.originalPrice ?? product.price,
        salePrice: product.salePrice ?? null,
        price: product.price,
        discountPercent: getDiscountPercent(product),
      },
    });
  } catch {
    return error('Failed to load product.', 500);
  }
}

export async function PUT(req, { params }) {
  try {
    const { response } = await requireAdminOrResponse();
    if (response) return response;
    const body = await req.json().catch(() => ({}));
    const { id } = await params;

    const allowed = [
      'name', 'slug', 'category', 'categoryLabel', 'regularPrice', 'salePrice', 'price',
      'originalPrice', 'badge', 'description', 'image', 'images', 'alt', 'sku', 'stock',
      'enabled', 'isNew', 'isBestseller', 'displayOrder', 'seoTitle', 'seoDescription',
    ];
    const patch = {};
    allowed.forEach((k) => {
      if (k in body) patch[k] = body[k];
    });
    if ('stock' in patch) patch.stock = Math.max(0, Math.floor(Number(patch.stock || 0)));
    if ('displayOrder' in patch) patch.displayOrder = Math.max(0, Math.floor(Number(patch.displayOrder || 0)));

    const products = await getCollection('products.json');
    const existing = products.find((p) => String(p.id) === id);
    if (!existing) return error('Product not found.', 404);

    if (['regularPrice', 'salePrice', 'price', 'originalPrice'].some((k) => k in patch)) {
      Object.assign(patch, normalizeProductPrices({
        regularPrice: patch.regularPrice ?? patch.originalPrice ?? existing.regularPrice ?? existing.originalPrice ?? existing.price,
        salePrice: patch.salePrice ?? patch.price ?? existing.salePrice,
      }));
    }

    const updated = await updateRecord('products.json', id, patch, `Update product ${id}`);
    if (!updated) return error('Product not found.', 404);
    return json({ ok: true, product: { ...updated, discountPercent: getDiscountPercent(updated) } });
  } catch (e) {
    return error('Failed to update product.', 500);
  }
}

export async function DELETE(req, { params }) {
  try {
    const { response } = await requireAdminOrResponse();
    if (response) return response;
    const { id } = await params;
    const ok = await deleteRecord('products.json', id, `Delete product ${id}`);
    if (!ok) return error('Product not found.', 404);
    return json({ ok: true });
  } catch (e) {
    return error('Failed to delete product.', 500);
  }
}
