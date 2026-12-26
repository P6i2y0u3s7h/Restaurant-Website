export const CURRENCY_SYMBOL = '₹';
export const TAX_RATE = 0.05; // 5% GST
export const DELIVERY_CHARGE_DEFAULT = 79;
export const FREE_DELIVERY_THRESHOLD = 1500;

export function formatPrice(amount) {
  const num = Number(amount || 0);
  return `${CURRENCY_SYMBOL}${num.toLocaleString('en-IN', {
    maximumFractionDigits: num % 1 === 0 ? 0 : 2,
  })}`;
}

export function roundMoney(amount) {
  return Math.round((Number(amount || 0) + Number.EPSILON) * 100) / 100;
}

export function evaluateCouponLocally(coupon, subtotal) {
  if (!coupon) {
    return { valid: false, discount: 0, message: 'Coupon code not found.' };
  }
  if (coupon.is_active === false) {
    return { valid: false, discount: 0, message: 'This coupon is currently inactive.' };
  }
  if (coupon.expires_at) {
    const today = new Date().toISOString().slice(0, 10);
    if (String(coupon.expires_at).slice(0, 10) < today) {
      return { valid: false, discount: 0, message: `Coupon ${coupon.code} has expired.` };
    }
  }
  if (
    coupon.usage_limit &&
    Number(coupon.used_count || 0) >= Number(coupon.usage_limit)
  ) {
    return { valid: false, discount: 0, message: 'Coupon usage limit reached.' };
  }
  const minOrder = Number(coupon.min_order_amount || 0);
  if (subtotal < minOrder) {
    return {
      valid: false,
      discount: 0,
      message: `Add ${formatPrice(minOrder - subtotal)} more to use ${coupon.code} (min. ${formatPrice(minOrder)}).`,
    };
  }

  let discount = 0;
  if (coupon.discount_type === 'percentage') {
    discount = (subtotal * Number(coupon.discount_value)) / 100;
    if (coupon.max_discount !== null && coupon.max_discount !== undefined) {
      discount = Math.min(discount, Number(coupon.max_discount));
    }
  } else {
    discount = Number(coupon.discount_value);
  }
  discount = roundMoney(Math.min(discount, subtotal));

  return {
    valid: true,
    discount,
    coupon,
    message: `${coupon.code} applied! You saved ${formatPrice(discount)}.`,
  };
}

export function calculateOrderTotals(items, orderType = 'delivery', coupon = null) {
  const subtotal = roundMoney(
    items.reduce((acc, item) => acc + Number(item.price) * Number(item.quantity), 0)
  );

  let discountAmount = 0;
  let validCoupon = null;
  let couponMessage = '';

  if (coupon && subtotal > 0) {
    const res = evaluateCouponLocally(coupon, subtotal);
    if (res.valid) {
      discountAmount = res.discount;
      validCoupon = coupon;
      couponMessage = res.message;
    } else {
      couponMessage = res.message;
    }
  }

  const taxable = Math.max(0, roundMoney(subtotal - discountAmount));
  const taxAmount = roundMoney(taxable * TAX_RATE);
  const deliveryCharge =
    orderType === 'pickup' || taxable === 0 || taxable >= FREE_DELIVERY_THRESHOLD
      ? 0
      : DELIVERY_CHARGE_DEFAULT;
  const totalAmount = roundMoney(taxable + taxAmount + deliveryCharge);
  const amountForFreeDelivery =
    orderType === 'delivery' && taxable < FREE_DELIVERY_THRESHOLD
      ? roundMoney(FREE_DELIVERY_THRESHOLD - taxable)
      : 0;

  return {
    subtotal,
    discountAmount,
    taxAmount,
    deliveryCharge,
    totalAmount,
    amountForFreeDelivery,
    validCoupon,
    couponMessage,
  };
}

export function formatDateTime(iso) {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export const ORDER_STAGES = [
  { key: 'placed', label: 'Order Placed', desc: 'Your order has been received.' },
  { key: 'confirmed', label: 'Order Confirmed', desc: 'Accepted by Aurelia concierge.' },
  { key: 'preparing', label: 'Preparing Food', desc: 'Crafted fresh over our white-oak hearth.' },
  { key: 'out_for_delivery', label: 'Ready / Out for Delivery', desc: 'Dispatched with insulated care.' },
  { key: 'delivered', label: 'Delivered', desc: 'Served warm — bon appétit.' },
];

export function getStageIndex(status) {
  const idx = ORDER_STAGES.findIndex((s) => s.key === status);
  return idx === -1 ? 0 : idx;
}
