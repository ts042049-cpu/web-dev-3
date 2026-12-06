const PROMO_CODES = {
  WELCOME10: {
    code: 'WELCOME10',
    type: 'percent',
    value: 10,
    minSubtotal: 999,
    description: '10% off orders over ₹999',
  },
  SPHERE20: {
    code: 'SPHERE20',
    type: 'percent',
    value: 20,
    minSubtotal: 4999,
    description: '20% off orders over ₹4,999',
  },
  FLAT500: {
    code: 'FLAT500',
    type: 'fixed',
    value: 500,
    minSubtotal: 2999,
    description: '₹500 off orders over ₹2,999',
  },
};

const FREE_SHIPPING_THRESHOLD = 1999;
const STANDARD_SHIPPING_FEE = 99;

const calculateOrderTotals = (items, promoCodeInput = '') => {
  const subtotal = Number(
    items.reduce((sum, item) => sum + item.price * item.quantity, 0).toFixed(2)
  );

  let discount = 0;
  let appliedPromoCode = '';
  const code = String(promoCodeInput || '').trim().toUpperCase();

  if (code && PROMO_CODES[code]) {
    const promo = PROMO_CODES[code];
    if (subtotal >= promo.minSubtotal) {
      appliedPromoCode = promo.code;
      if (promo.type === 'percent') {
        discount = Number(((subtotal * promo.value) / 100).toFixed(2));
      } else {
        discount = Math.min(subtotal, promo.value);
      }
    }
  }

  const discountedSubtotal = Math.max(0, subtotal - discount);
  const shipping =
    subtotal === 0 || discountedSubtotal >= FREE_SHIPPING_THRESHOLD
      ? 0
      : STANDARD_SHIPPING_FEE;
  const total = Number((discountedSubtotal + shipping).toFixed(2));

  return {
    subtotal,
    discount,
    shipping,
    total,
    promoCode: appliedPromoCode,
    freeShippingThreshold: FREE_SHIPPING_THRESHOLD,
  };
};

module.exports = {
  PROMO_CODES,
  FREE_SHIPPING_THRESHOLD,
  STANDARD_SHIPPING_FEE,
  calculateOrderTotals,
};
