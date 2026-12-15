export function asNumber(value, fallback = 0) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

export function getRegularPrice(product) {
  if (!product) return 0;
  const regular = asNumber(product.regularPrice, 0);
  if (regular > 0) return regular;
  const original = asNumber(product.originalPrice, 0);
  if (original > 0) return original;
  return asNumber(product.price, 0);
}

export function getSalePrice(product) {
  if (!product) return 0;
  const regular = getRegularPrice(product);
  const sale = asNumber(product.salePrice, 0);
  const price = asNumber(product.price, 0);
  const candidate = sale > 0 ? sale : price;
  return candidate > 0 && candidate < regular ? candidate : regular;
}

export function getDiscountPercent(product) {
  const regular = getRegularPrice(product);
  const sale = getSalePrice(product);
  if (!regular || sale >= regular) return 0;
  return Math.round(((regular - sale) / regular) * 100);
}

export function normalizeProductPrices(input = {}) {
  const regular = Math.max(0, Math.floor(asNumber(
    input.regularPrice ?? input.originalPrice ?? input.price,
    0,
  )));
  const rawSale = input.salePrice;
  const parsedSale = rawSale === '' || rawSale === null || rawSale === undefined
    ? 0
    : Math.max(0, Math.floor(asNumber(rawSale, 0)));
  const hasSale = parsedSale > 0 && parsedSale < regular;
  const sale = hasSale ? parsedSale : null;
  const effective = hasSale ? sale : regular;
  return {
    regularPrice: regular,
    salePrice: sale,
    price: effective,
    originalPrice: regular || null,
  };
}

export function formatINR(value) {
  return `₹${Math.max(0, Math.floor(asNumber(value, 0))).toLocaleString('en-IN')}`;
}
