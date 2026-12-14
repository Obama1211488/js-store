const VIP_DISCOUNT_PERCENT = 5;
const PROMO_CODES = new Map([["JS10", 10]]);
const FREE_DELIVERY_FROM = 500_000;
const DELIVERY_PRICE = 29_900;

export function calculateTotals(items, customer, promoCode) {
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  if (subtotal === 0) {
    return {
      subtotal: 0,
      discountPercent: 0,
      discountAmount: 0,
      subtotalAfterDiscount: 0,
      delivery: 0,
      total: 0,
      appliedPromoCode: null,
    };
  }

  const code = (promoCode ?? "").trim().toUpperCase();
  const promoPercent = PROMO_CODES.get(code) ?? 0;
  const vipPercent = customer.isVip ? VIP_DISCOUNT_PERCENT : 0;
  const discountPercent = Math.max(vipPercent, promoPercent);

  const discountAmount = Math.round((subtotal * discountPercent) / 100);
  const subtotalAfterDiscount = subtotal - discountAmount;
  const delivery = subtotalAfterDiscount >= FREE_DELIVERY_FROM ? 0 : DELIVERY_PRICE;

  return {
    subtotal,
    discountPercent,
    discountAmount,
    subtotalAfterDiscount,
    delivery,
    total: subtotalAfterDiscount + delivery,
    appliedPromoCode: promoPercent > vipPercent ? code : null,
  };
}

const rubles = new Intl.NumberFormat("ru-RU", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatMoney(kopecks) {
  return `${rubles.format(kopecks / 100)} ₽`;
}
