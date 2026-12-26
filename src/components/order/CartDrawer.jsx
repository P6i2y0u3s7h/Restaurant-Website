import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Plus,
  Minus,
  Trash2,
  ShoppingBag,
  Tag,
  Truck,
  Store,
  ArrowRight,
  Loader2,
  CheckCircle2,
} from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { formatPrice, FREE_DELIVERY_THRESHOLD } from '../../lib/format';
import { useToast } from '../ui/ToastProvider';

export function CartDrawer({ onProceedCheckout }) {
  const {
    items,
    itemCount,
    orderType,
    setOrderType,
    appliedCoupon,
    totals,
    isOpen,
    closeCart,
    updateQuantity,
    removeItem,
    clearCart,
    applyCoupon,
    removeCoupon,
  } = useCart();
  const { showToast } = useToast();

  const [couponInput, setCouponInput] = useState('');
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponError, setCouponError] = useState('');

  const handleApplyCoupon = async (e) => {
    e?.preventDefault();
    setCouponError('');
    if (!couponInput.trim()) {
      setCouponError('Enter a coupon code.');
      return;
    }
    setCouponLoading(true);
    try {
      const res = await applyCoupon(couponInput.trim());
      if (res.valid) {
        showToast(res.message);
        setCouponInput('');
      } else {
        setCouponError(res.message);
      }
    } catch (err) {
      setCouponError(err.message || 'Could not validate coupon.');
    } finally {
      setCouponLoading(false);
    }
  };

  const progressPct = Math.min(
    100,
    Math.round(
      (Math.max(0, totals.subtotal - totals.discountAmount) /
        FREE_DELIVERY_THRESHOLD) *
        100
    )
  );

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeCart}
            className="fixed inset-0 z-[110] bg-black/75 backdrop-blur-sm"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
            aria-label="Shopping Bag"
            className="fixed inset-y-0 right-0 z-[120] flex w-full max-w-[440px] flex-col border-l border-gold/25 bg-obsidian-deep shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-gold/15 px-6 py-5">
              <div className="flex items-center gap-3">
                <ShoppingBag className="h-5 w-5 text-gold" />
                <div>
                  <h2 className="font-serif text-2xl leading-none text-cream">
                    Your Bag
                  </h2>
                  <span className="text-[10.5px] uppercase tracking-[0.22em] text-silver">
                    {itemCount} {itemCount === 1 ? 'item' : 'items'}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {items.length > 0 && (
                  <button
                    type="button"
                    onClick={clearCart}
                    className="text-[10.5px] uppercase tracking-[0.18em] text-silver hover:text-red-300 transition-colors px-2 py-1"
                  >
                    Clear
                  </button>
                )}
                <button
                  type="button"
                  onClick={closeCart}
                  aria-label="Close bag"
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 text-cream hover:border-gold hover:text-gold"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {items.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
                <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-full border border-gold/25 bg-obsidian-card text-gold/70">
                  <ShoppingBag className="h-7 w-7" />
                </div>
                <h3 className="font-serif text-3xl text-cream">Your bag is empty</h3>
                <p className="mt-2 text-sm text-silver">
                  Explore our wood-fired dishes, artisan pizzas, burgers, and cellar pours to begin an order.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    closeCart();
                    const el = document.getElementById('menu');
                    if (el) el.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="btn-luxury mt-7"
                >
                  Browse Menu
                </button>
              </div>
            ) : (
              <>
                {/* Delivery / Pickup Toggle + Free Delivery Progress */}
                <div className="border-b border-white/10 px-6 py-4 space-y-3">
                  <div className="grid grid-cols-2 border border-gold/20 bg-obsidian-card p-1">
                    {[
                      { id: 'delivery', label: 'Delivery', icon: Truck },
                      { id: 'pickup', label: 'Pickup', icon: Store },
                    ].map(({ id, label, icon: Icon }) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setOrderType(id)}
                        className={`flex items-center justify-center gap-2 py-2 text-[11px] font-semibold uppercase tracking-[0.2em] transition-colors ${
                          orderType === id
                            ? 'bg-gold text-obsidian'
                            : 'text-silver hover:text-cream'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        {label}
                      </button>
                    ))}
                  </div>

                  {orderType === 'delivery' && (
                    <div>
                      <div className="flex justify-between text-[11px] text-cream-muted/85 mb-1.5">
                        {totals.amountForFreeDelivery > 0 ? (
                          <span>
                            Add{' '}
                            <span className="text-gold font-semibold">
                              {formatPrice(totals.amountForFreeDelivery)}
                            </span>{' '}
                            for complimentary delivery
                          </span>
                        ) : (
                          <span className="text-emerald-300">
                            Complimentary delivery unlocked!
                          </span>
                        )}
                        <span className="text-gold">{progressPct}%</span>
                      </div>
                      <div className="h-1 w-full overflow-hidden bg-white/10">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${progressPct}%` }}
                          className="h-full bg-gold"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Items List */}
                <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
                  {items.map((item) => (
                    <div
                      key={item.id}
                      className="flex gap-3.5 border border-white/10 bg-obsidian-card/75 p-3"
                    >
                      <img
                        src={item.image_url}
                        alt={item.name}
                        className="h-20 w-20 shrink-0 object-cover border border-gold/15"
                      />
                      <div className="flex flex-1 flex-col min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="font-serif text-lg leading-tight text-cream truncate">
                            {item.name}
                          </h4>
                          <button
                            type="button"
                            onClick={() => removeItem(item.id)}
                            aria-label={`Remove ${item.name}`}
                            className="text-silver/70 hover:text-red-300 transition-colors"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <span className="text-[10px] uppercase tracking-[0.18em] text-gold/75">
                          {item.category}
                        </span>
                        <div className="mt-auto flex items-center justify-between pt-2">
                          <div className="inline-flex items-center border border-gold/30 bg-obsidian">
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.id, item.quantity - 1)}
                              aria-label="Decrease quantity"
                              className="flex h-7 w-7 items-center justify-center text-gold hover:bg-gold hover:text-obsidian transition-colors"
                            >
                              <Minus className="h-3 w-3" />
                            </button>
                            <span className="min-w-[26px] text-center text-xs font-semibold text-cream">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.id, item.quantity + 1)}
                              aria-label="Increase quantity"
                              className="flex h-7 w-7 items-center justify-center text-gold hover:bg-gold hover:text-obsidian transition-colors"
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>
                          <span className="font-serif text-xl text-gold">
                            {formatPrice(item.price * item.quantity)}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Coupon & Totals Footer */}
                <div className="border-t border-gold/20 bg-obsidian px-6 py-5 space-y-4">
                  {/* Coupon section */}
                  {appliedCoupon && totals.validCoupon ? (
                    <div className="flex items-center justify-between border border-emerald-400/40 bg-emerald-950/25 px-3.5 py-2.5 text-xs">
                      <div className="flex items-center gap-2 text-emerald-200">
                        <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                        <span>
                          <strong className="font-mono">{appliedCoupon.code}</strong>{' '}
                          applied (−{formatPrice(totals.discountAmount)})
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={removeCoupon}
                        className="text-[10.5px] uppercase tracking-wider text-silver hover:text-cream"
                      >
                        Remove
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={handleApplyCoupon} className="space-y-1.5">
                      <div className="flex">
                        <div className="relative flex-1">
                          <Tag className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gold/75" />
                          <input
                            type="text"
                            value={couponInput}
                            onChange={(e) => {
                              setCouponInput(e.target.value.toUpperCase());
                              setCouponError('');
                            }}
                            placeholder="Coupon code (e.g. AURELIA20)"
                            className="input-luxury !pl-9 !py-2.5 !text-xs uppercase font-mono tracking-wider !border-r-0"
                          />
                        </div>
                        <button
                          type="submit"
                          disabled={couponLoading}
                          className="border border-gold/60 bg-gold/10 px-4 text-[10.5px] font-semibold uppercase tracking-[0.18em] text-gold hover:bg-gold hover:text-obsidian transition-colors"
                        >
                          {couponLoading ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            'Apply'
                          )}
                        </button>
                      </div>
                      {(couponError || (appliedCoupon && totals.couponMessage)) && (
                        <p className="text-[11px] text-amber-300">
                          {couponError || totals.couponMessage}
                        </p>
                      )}
                    </form>
                  )}

                  {/* Breakdown */}
                  <div className="space-y-1.5 text-xs text-cream-muted/85">
                    <div className="flex justify-between">
                      <span>Subtotal</span>
                      <span>{formatPrice(totals.subtotal)}</span>
                    </div>
                    {totals.discountAmount > 0 && (
                      <div className="flex justify-between text-emerald-300">
                        <span>Coupon Discount</span>
                        <span>−{formatPrice(totals.discountAmount)}</span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span>GST (5%)</span>
                      <span>{formatPrice(totals.taxAmount)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>
                        {orderType === 'pickup' ? 'Pickup Fee' : 'Delivery Charge'}
                      </span>
                      <span>
                        {totals.deliveryCharge === 0 ? (
                          <span className="text-emerald-300">FREE</span>
                        ) : (
                          formatPrice(totals.deliveryCharge)
                        )}
                      </span>
                    </div>
                    <div className="flex items-baseline justify-between border-t border-white/10 pt-2.5 text-base font-medium text-cream">
                      <span>Total Payable</span>
                      <span className="font-serif text-2xl text-gold">
                        {formatPrice(totals.totalAmount)}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      closeCart();
                      onProceedCheckout();
                    }}
                    className="btn-luxury-solid w-full"
                  >
                    Proceed to Checkout
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
