/**
 * Authoritative variant resolver for size / weight / capacity pricing.
 */
const resolveVariantPricing = (product, selectedSize = '') => {
  const basePrice = Number(product?.price || 0);
  const baseOriginal = Number(product?.originalPrice || basePrice);
  const options = product?.variants?.sizeOptions;

  if (!Array.isArray(options) || options.length === 0) {
    return {
      label: String(selectedSize || product?.variants?.sizes?.[0] || '').trim(),
      weight: '',
      price: basePrice,
      originalPrice: baseOriginal >= basePrice ? baseOriginal : basePrice,
    };
  }

  const normalized = String(selectedSize || '').trim().toLowerCase();
  const matched =
    options.find((opt) => String(opt.label || '').trim().toLowerCase() === normalized) ||
    options[0];

  const price = Number(matched.price ?? basePrice);
  const origRaw = Number(matched.originalPrice ?? matched.price ?? baseOriginal);
  const originalPrice = origRaw >= price ? origRaw : price;

  return {
    label: String(matched.label || selectedSize || '').trim(),
    weight: String(matched.weight || '').trim(),
    price: Number.isFinite(price) ? price : basePrice,
    originalPrice: Number.isFinite(originalPrice) ? originalPrice : baseOriginal,
  };
};

module.exports = {
  resolveVariantPricing,
};
