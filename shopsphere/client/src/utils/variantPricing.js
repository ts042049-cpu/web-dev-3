export const getSizeOptions = (product) => {
  const basePrice = Number(product?.price || 0);
  const baseOriginal = Number(product?.originalPrice || basePrice);
  const rawOptions = product?.variants?.sizeOptions;

  if (Array.isArray(rawOptions) && rawOptions.length > 0) {
    return rawOptions.map((opt) => {
      const price = Number(opt.price ?? basePrice);
      const origRaw = Number(opt.originalPrice ?? price);
      return {
        label: String(opt.label || '').trim(),
        weight: String(opt.weight || '').trim(),
        price: Number.isFinite(price) ? price : basePrice,
        originalPrice: Number.isFinite(origRaw) && origRaw >= price ? origRaw : price,
      };
    });
  }

  const fallbackSizes = product?.variants?.sizes;
  if (!Array.isArray(fallbackSizes) || fallbackSizes.length === 0) {
    return [];
  }

  return fallbackSizes.map((label) => ({
    label: String(label || '').trim(),
    weight: '',
    price: basePrice,
    originalPrice: baseOriginal >= basePrice ? baseOriginal : basePrice,
  }));
};

export const resolveVariantPricing = (product, selectedSize = '') => {
  const basePrice = Number(product?.price || 0);
  const baseOriginal = Number(product?.originalPrice || basePrice);
  const options = getSizeOptions(product);

  if (options.length === 0) {
    return {
      label: String(selectedSize || '').trim(),
      weight: '',
      price: basePrice,
      originalPrice: baseOriginal >= basePrice ? baseOriginal : basePrice,
    };
  }

  const normalized = String(selectedSize || '').trim().toLowerCase();
  return (
    options.find((opt) => opt.label.toLowerCase() === normalized) ||
    options[0]
  );
};
