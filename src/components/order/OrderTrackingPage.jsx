import React, { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Search,
  CheckCircle2,
  ChefHat,
  Truck,
  PackageCheck,
  Clock,
  RefreshCw,
  AlertCircle,
  XCircle,
} from 'lucide-react';
import { Logo } from '../ui/Logo';
import { DiamondDivider } from '../ui/Ornament';
import {
  fetchOrderByNumber,
  getRecentOrderNumbers,
} from '../../services/api';
import { isSupabaseConfigured, supabase } from '../../lib/supabase';
import {
  ORDER_STAGES,
  getStageIndex,
  formatPrice,
  formatDateTime,
} from '../../lib/format';

const STAGE_ICONS = {
  placed: Clock,
  confirmed: CheckCircle2,
  preparing: ChefHat,
  out_for_delivery: Truck,
  delivered: PackageCheck,
};

export function OrderTrackingPage({ initialOrderNumber = '', onBackHome }) {
  const [query, setQuery] = useState(initialOrderNumber);
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [recentNumbers] = useState(() => getRecentOrderNumbers());

  const lookup = useCallback(async (code) => {
    const clean = String(code || '').trim().toUpperCase();
    if (!clean) return;
    setLoading(true);
    setError('');
    try {
      const data = await fetchOrderByNumber(clean);
      setOrder(data);
    } catch (err) {
      setOrder(null);
      setError(err.message || 'Order not found.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (initialOrderNumber) {
      setQuery(initialOrderNumber);
      lookup(initialOrderNumber);
    }
  }, [initialOrderNumber, lookup]);

  // Live updates: Supabase Realtime OR 12s poll + localStorage cross-tab sync
  useEffect(() => {
    if (!order?.order_number) return undefined;

    const currentNumber = order.order_number;
    const onStorage = (e) => {
      if (e.key === 'aurelia_demo_orders_v2') {
        lookup(currentNumber);
      }
    };
    window.addEventListener('storage', onStorage);

    let channel = null;
    if (isSupabaseConfigured && supabase) {
      channel = supabase
        .channel(`order-track-${currentNumber}`)
        .on(
          'postgres_changes',
          {
            event: 'UPDATE',
            schema: 'public',
            table: 'orders',
            filter: `order_number=eq.${currentNumber}`,
          },
          (payload) => {
            if (payload?.new) setOrder(payload.new);
          }
        )
        .subscribe();
    }

    const pollTimer = window.setInterval(() => {
      lookup(currentNumber);
    }, 15000);

    return () => {
      window.removeEventListener('storage', onStorage);
      window.clearInterval(pollTimer);
      if (channel && supabase) supabase.removeChannel(channel);
    };
  }, [order?.order_number, lookup]);

  const currentStageIdx = order ? getStageIndex(order.status) : 0;
  const isCancelled = order?.status === 'cancelled';

  return (
    <div className="min-h-screen bg-obsidian-deep text-cream">
      <header className="sticky top-0 z-40 border-b border-gold/20 bg-obsidian/95 backdrop-blur-md">
        <div className="container-luxury flex items-center justify-between py-4">
          <Logo compact onClick={onBackHome} />
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-2 border border-white/15 px-3.5 py-2 text-[11px] uppercase tracking-[0.18em] text-cream-muted hover:border-gold hover:text-gold"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Return Home
          </button>
        </div>
      </header>

      <main className="container-luxury py-12 lg:py-16 max-w-4xl">
        <div className="text-center mb-10">
          <span className="section-subtitle">Real-Time Status</span>
          <h1 className="mt-2 font-serif text-4xl sm:text-5xl text-cream">
            Live Order Tracking
          </h1>
          <DiamondDivider className="my-5" />
          <p className="text-sm text-silver">
            Enter your order number to follow every stage from hearth preparation to your doorstep.
          </p>
        </div>

        {/* Search form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            lookup(query);
          }}
          className="mx-auto flex max-w-xl flex-col sm:flex-row gap-3 mb-6"
        >
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-gold/80" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value.toUpperCase())}
              placeholder="Order ID (e.g. AUR-ORD-1043)"
              className="input-luxury !pl-11 font-mono uppercase tracking-wider"
            />
          </div>
          <button type="submit" disabled={loading} className="btn-luxury-solid">
            {loading ? 'Searching...' : 'Track Order'}
          </button>
        </form>

        {/* Quick suggestions */}
        <div className="flex flex-wrap items-center justify-center gap-2 mb-12 text-xs">
          <span className="text-silver uppercase tracking-wider text-[10px]">
            Try / Recent:
          </span>
          {[...new Set([...recentNumbers, 'AUR-ORD-1043', 'AUR-ORD-1044', 'AUR-ORD-1041'])]
            .slice(0, 5)
            .map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => {
                  setQuery(code);
                  lookup(code);
                }}
                className="border border-gold/25 bg-obsidian-card px-2.5 py-1 font-mono text-[11px] text-gold hover:border-gold hover:bg-gold/10 transition-colors"
              >
                {code}
              </button>
            ))}
        </div>

        {error && (
          <div className="mx-auto max-w-xl flex items-center gap-3 border border-red-500/40 bg-red-950/30 px-5 py-4 text-sm text-red-200 mb-8">
            <AlertCircle className="h-5 w-5 shrink-0 text-red-400" />
            {error}
          </div>
        )}

        {order && (
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            className="border border-gold/25 bg-obsidian-card p-6 sm:p-10 space-y-10"
          >
            {/* Header Summary */}
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-6">
              <div>
                <span className="text-[10.5px] uppercase tracking-[0.24em] text-silver">
                  Tracking Reference
                </span>
                <h2 className="font-mono text-2xl sm:text-3xl font-semibold text-gold mt-1">
                  {order.order_number}
                </h2>
                <p className="mt-1 text-xs text-silver">
                  Placed {formatDateTime(order.created_at)} ·{' '}
                  <span className="uppercase">{order.order_type}</span> ·{' '}
                  <span className="text-emerald-300 uppercase">
                    Payment {order.payment_status}
                  </span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => lookup(order.order_number)}
                className="inline-flex items-center gap-1.5 border border-gold/30 px-3 py-2 text-[10.5px] uppercase tracking-[0.18em] text-gold hover:bg-gold/10"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
                Refresh Status
              </button>
            </div>

            {isCancelled ? (
              <div className="flex items-center gap-4 border border-red-500/40 bg-red-950/25 p-5 text-red-200">
                <XCircle className="h-7 w-7 shrink-0 text-red-400" />
                <div>
                  <h3 className="font-serif text-2xl">Order Cancelled</h3>
                  <p className="text-xs text-red-200/80">
                    This order was cancelled. Please reach out to concierge if you have questions.
                  </p>
                </div>
              </div>
            ) : (
              /* 5-Stage Animated Progress Tracker */
              <div className="relative">
                <div className="grid grid-cols-1 gap-6 md:grid-cols-5 md:gap-3">
                  {ORDER_STAGES.map((stageItem, idx) => {
                    const Icon = STAGE_ICONS[stageItem.key] || Clock;
                    const done = idx <= currentStageIdx;
                    const current = idx === currentStageIdx;
                    const histEntry = (order.status_history || []).find(
                      (h) => h.stage === stageItem.key
                    );
                    const stageLabel =
                      stageItem.key === 'out_for_delivery'
                        ? order.order_type === 'pickup'
                          ? 'Ready for Pickup'
                          : 'Out for Delivery'
                        : stageItem.label;

                    return (
                      <div
                        key={stageItem.key}
                        className="relative flex md:flex-col items-start md:items-center gap-4 md:gap-3 md:text-center"
                      >
                        <div
                          className={`relative z-10 flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 transition-all duration-500 ${
                            done
                              ? 'border-gold bg-gold text-obsidian shadow-[0_0_20px_rgba(228,197,144,0.4)]'
                              : 'border-white/20 bg-obsidian text-silver'
                          } ${current ? 'ring-4 ring-gold/25' : ''}`}
                        >
                          <Icon className="h-5 w-5" />
                        </div>

                        <div className="min-w-0">
                          <p
                            className={`text-xs font-semibold uppercase tracking-[0.15em] ${
                              done ? 'text-gold' : 'text-silver'
                            }`}
                          >
                            {stageLabel}
                          </p>
                          <p className="mt-1 text-[11px] text-silver/85">
                            {histEntry?.note || stageItem.desc}
                          </p>
                          {histEntry?.timestamp && (
                            <p className="mt-1 text-[10px] text-gold/75">
                              {formatDateTime(histEntry.timestamp)}
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Connecting desktop line */}
                <div className="hidden md:block absolute top-6 left-[10%] right-[10%] h-[2px] bg-white/10 -z-0">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{
                      width: `${(currentStageIdx / (ORDER_STAGES.length - 1)) * 100}%`,
                    }}
                    transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                    className="h-full bg-gold"
                  />
                </div>
              </div>
            )}

            {/* Receipt Details */}
            <div className="grid grid-cols-1 gap-8 border-t border-white/10 pt-8 md:grid-cols-2">
              <div>
                <h3 className="font-serif text-2xl text-cream mb-4">Items Ordered</h3>
                <ul className="space-y-3 text-sm">
                  {(order.items || []).map((item, i) => (
                    <li
                      key={`${item.id}-${i}`}
                      className="flex justify-between gap-3 border-b border-white/5 pb-2"
                    >
                      <span className="text-cream-muted">
                        {item.quantity} × {item.name}
                      </span>
                      <span className="text-gold shrink-0">
                        {formatPrice(item.line_total ?? item.price * item.quantity)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="space-y-2 text-sm border border-gold/15 bg-obsidian p-5">
                <h3 className="font-serif text-2xl text-cream mb-3">Bill Summary</h3>
                <div className="flex justify-between text-cream-muted">
                  <span>Subtotal</span>
                  <span>{formatPrice(order.subtotal)}</span>
                </div>
                {Number(order.discount_amount) > 0 && (
                  <div className="flex justify-between text-emerald-300">
                    <span>Coupon ({order.coupon_code})</span>
                    <span>−{formatPrice(order.discount_amount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-cream-muted">
                  <span>GST (5%)</span>
                  <span>{formatPrice(order.tax_amount)}</span>
                </div>
                <div className="flex justify-between text-cream-muted">
                  <span>Delivery</span>
                  <span>
                    {Number(order.delivery_charge) === 0
                      ? 'FREE'
                      : formatPrice(order.delivery_charge)}
                  </span>
                </div>
                <div className="flex items-baseline justify-between border-t border-white/10 pt-3 text-base text-cream">
                  <span>Total</span>
                  <span className="font-serif text-2xl text-gold">
                    {formatPrice(order.total_amount)}
                  </span>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </main>
    </div>
  );
}
