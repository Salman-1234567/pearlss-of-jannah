import { NextRequest } from 'next/server';
import { json, error, requireAdminOrResponse, getCollection, createRecord, asNumber, slugify } from '@/lib/api-helpers';
import { normalizeProductPrices, getDiscountPercent } from '@/lib/catalog';

export const dynamic = 'force-dynamic';

export async function GET(req) {
  try {
    const { searchParams } = new URL(req.url);
    const includeDisabled = searchParams.get('includeDisabled') === 'true';
    const { session, response } = await requireAdminOrResponse();
    // Diagnostic: API called, method, includeDisabled flag
    console.log('[PRODUCTS GET] includeDisabled=%s session=%s'.replace(/\n/g, ''), includeDisabled, !!session);
    let products = await getCollection('products.json');
    if (!includeDisabled || !session) {
      products = products.filter((p) => p.enabled !== false);
    }
    products.sort((a, b) => (asNumber(a.displayOrder, 99) - asNumber(b.displayOrder, 99)));
    const decorated = products.map((p) => ({
      ...p,
      regularPrice: asNumber(p.regularPrice ?? p.originalPrice ?? p.price, 0),
      salePrice: p.salePrice ?? null,
      price: asNumber(p.price, 0),
      discountPercent: getDiscountPercent(p),
    }));
    return json({ ok: true, products: decorated });
  } catch (e) {
    return error('Failed to load products.', 500);
  }
}

export async function POST(req) {
  try {
    const { response } = await requireAdminOrResponse();
    if (response) return response;
    const body = await req.json().catch(() => ({}));
    if (!body.name || !String(body.name).trim()) return error('Product name is required.');
    const prices = normalizeProductPrices({
      regularPrice: body.regularPrice ?? body.originalPrice ?? body.price,
      salePrice: body.salePrice,
    });
    if (prices.regularPrice <= 0) return error('Regular price must be greater than zero.');

    const slug = body.slug ? slugify(body.slug) : slugify(body.name);
    const image = String(body.image || '').trim();

    const product = await createRecord('products.json', {
      name: String(body.name).trim(),
      slug,
      category: String(body.category || 'tote').trim(),
      categoryLabel: String(body.categoryLabel || body.category || 'Product').trim(),
      ...prices,
      badge: String(body.badge || '').trim() || null,
      description: String(body.description || '').trim(),
      image,
      images: Array.isArray(body.images) && body.images.length ? body.images.map(String) : image ? [image] : [],
      alt: String(body.alt || body.name || '').trim(),
      sku: String(body.sku || '').trim(),
      stock: Math.max(0, Math.floor(asNumber(body.stock, 0))),
      enabled: body.enabled !== false,
      isNew: !!body.isNew,
      isBestseller: !!body.isBestseller,
      displayOrder: Math.max(0, Math.floor(asNumber(body.displayOrder, 99))),
      seoTitle: String(body.seoTitle || '').trim(),
      seoDescription: String(body.seoDescription || '').trim(),
    }, 'pp', 'Create product');

    // Diagnostic: product created successfully
    console.log('[PRODUCTS POST] created id=%s name=%s'.replace(/\n/g, '', product.id || 'N/A', product.name || 'N/A'));

    return json({ ok: true, product }, 201);
  } catch (e) {
    // Diagnostic: product creation failed
    console.log('[PRODUCTS POST] failed: %s'.replace(/\n/g, '', (e.message || '').slice(0, 100)));
    return error('Failed to create product.', 500);
  }
}

