import { notFound } from 'next/navigation';
import { readJSONSafe } from '@/lib/storage';
import { getRegularPrice, getSalePrice, getDiscountPercent } from '@/lib/catalog';
import ProductDetail from '@/components/ProductDetail';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const products = await readJSONSafe('products.json', []);
  const product = (products || []).find((p) => String(p.slug) === slug || String(p.id) === slug);
  if (!product) return { title: 'Product not found | Pearl Purse' };
  return {
    title: product.seoTitle || `${product.name} | Pearl Purse`,
    description: product.seoDescription || product.description || 'A curated handbag from Pearl Purse.',
  };
}

export default async function ProductPage({ params }) {
  const { slug } = await params;
  const products = await readJSONSafe('products.json', []);
  const product = (products || []).find((p) => String(p.slug) === slug || String(p.id) === slug);
  if (!product || product.enabled === false) notFound();

  const decorated = {
    ...product,
    regularPrice: getRegularPrice(product),
    salePrice: product.salePrice ?? null,
    price: getSalePrice(product),
    discountPercent: getDiscountPercent(product),
  };

  return <ProductDetail product={decorated} />;
}
